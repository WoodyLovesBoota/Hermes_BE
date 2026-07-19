import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, Collection, CollectionItem } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { resolveOwnerId } from '../common/owner/owner.util';
import { EventsService } from '../events/events.service';
import {
  COLLECTION_NAME_RE,
  CollectionSchema,
  assertSchemaAdditive,
  parseSchema,
  validateItemData,
} from './schema.util';

/** API 와이어 포맷 — 스킬/프론트 규약이 snake_case 라 Prisma 필드를 매핑해 내보낸다. */
export interface CollectionDto {
  name: string;
  display_name: string;
  icon: string | null;
  schema: CollectionSchema;
  created_at: Date;
  updated_at: Date;
}

export interface ItemDto {
  id: string;
  collection: string;
  data: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

/** 아이템 정렬에 항상 허용되는 메타 컬럼 (schema key 는 컬렉션별로 추가 허용). */
const META_SORT_KEYS = ['created_at', 'updated_at'] as const;

/**
 * 제네릭 컬렉션 서비스.
 *
 * 기존 도메인 모듈(items/cart/...)이 "스킬마다 모듈 복붙" 패턴인 것과 달리,
 * 이 모듈 하나가 에이전트가 런타임에 등록하는 모든 컬렉션의 CRUD 를 담당한다.
 * 모든 변경은 EventsService 로 브로드캐스트되어 프론트 탭이 실시간 반영된다.
 */
@Injectable()
export class CollectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly events: EventsService,
  ) {}

  private get ownerId(): string {
    return resolveOwnerId(this.config);
  }

  private toCollectionDto(row: Collection): CollectionDto {
    return {
      name: row.name,
      display_name: row.displayName,
      icon: row.icon,
      schema: row.schema as unknown as CollectionSchema,
      created_at: row.createdAt,
      updated_at: row.updatedAt,
    };
  }

  private toItemDto(row: CollectionItem): ItemDto {
    return {
      id: row.id,
      collection: row.collection,
      data: row.data as Record<string, unknown>,
      created_at: row.createdAt,
      updated_at: row.updatedAt,
    };
  }

  /** 존재 + 소유권 확인. 없으면 404 에 기존 컬렉션 목록을 담아 자기수정을 돕는다. */
  private async findRowOrThrow(name: string): Promise<Collection> {
    const row = await this.prisma.collection.findFirst({
      where: { name, ownerId: this.ownerId },
    });
    if (!row) {
      const existing = await this.prisma.collection.findMany({
        where: { ownerId: this.ownerId },
        select: { name: true },
        orderBy: { createdAt: 'asc' },
      });
      throw new NotFoundException({
        message:
          `컬렉션 "${name}" 이 없습니다. ` +
          `존재하는 컬렉션: ${existing.map((c) => c.name).join(', ') || '(없음)'}. ` +
          `필요하면 POST /api/collections 로 먼저 생성하세요.`,
        error: 'NotFound',
        details: { existing_collections: existing.map((c) => c.name) },
      });
    }
    return row;
  }

  // ── 컬렉션 CRUD ────────────────────────────────────────────────────────────

  async create(body: unknown): Promise<CollectionDto> {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException(
        '본문은 {name, display_name, schema, icon?} 형태의 JSON 객체여야 합니다.',
      );
    }
    const raw = body as Record<string, unknown>;

    const name = raw.name;
    if (typeof name !== 'string' || !COLLECTION_NAME_RE.test(name)) {
      throw new BadRequestException(
        `name "${String(name)}" 이 유효하지 않습니다. ` +
          `영문 snake_case (정규식 ${COLLECTION_NAME_RE.source}) 만 허용됩니다. 예: "places"`,
      );
    }
    const displayName = raw.display_name;
    if (typeof displayName !== 'string' || displayName.trim() === '') {
      throw new BadRequestException('display_name 은 비어 있지 않은 문자열이어야 합니다.');
    }
    const icon = raw.icon;
    if (icon !== undefined && icon !== null && typeof icon !== 'string') {
      throw new BadRequestException('icon 은 문자열(아이콘 이름)이어야 합니다.');
    }
    const schema = parseSchema(raw.schema);

    const existing = await this.prisma.collection.findFirst({
      where: { name, ownerId: this.ownerId },
    });
    if (existing) {
      // 이미 있으면 409 + 기존 정보 반환 — 에이전트는 이걸 보고 그대로 재사용하면 된다.
      throw new ConflictException({
        message: `컬렉션 "${name}" 이 이미 존재합니다. 기존 스키마를 details.existing 에서 확인하고 그대로 사용하세요.`,
        error: 'Conflict',
        details: { existing: this.toCollectionDto(existing) },
      });
    }

    const created = await this.prisma.collection.create({
      data: {
        name,
        displayName: displayName.trim(),
        icon: (icon as string | null | undefined) ?? null,
        schema: schema as unknown as Prisma.InputJsonValue,
        ownerId: this.ownerId,
      },
    });
    this.events.emit({ type: 'collection_created', collection: name });
    return this.toCollectionDto(created);
  }

  async findAll(): Promise<CollectionDto[]> {
    const rows = await this.prisma.collection.findMany({
      where: { ownerId: this.ownerId },
      orderBy: { createdAt: 'asc' }, // 탭 순서 = 생성순
    });
    return rows.map((r) => this.toCollectionDto(r));
  }

  async findOne(name: string): Promise<CollectionDto> {
    return this.toCollectionDto(await this.findRowOrThrow(name));
  }

  async update(name: string, body: unknown): Promise<CollectionDto> {
    const row = await this.findRowOrThrow(name);
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException(
        '본문은 {display_name?, icon?, schema?} 형태의 JSON 객체여야 합니다.',
      );
    }
    const raw = body as Record<string, unknown>;
    const data: Prisma.CollectionUpdateInput = {};

    if (raw.display_name !== undefined) {
      if (typeof raw.display_name !== 'string' || raw.display_name.trim() === '') {
        throw new BadRequestException('display_name 은 비어 있지 않은 문자열이어야 합니다.');
      }
      data.displayName = raw.display_name.trim();
    }
    if (raw.icon !== undefined) {
      if (raw.icon !== null && typeof raw.icon !== 'string') {
        throw new BadRequestException('icon 은 문자열 또는 null 이어야 합니다.');
      }
      data.icon = raw.icon;
    }
    if (raw.schema !== undefined) {
      const next = parseSchema(raw.schema);
      assertSchemaAdditive(row.schema as unknown as CollectionSchema, next);
      data.schema = next as unknown as Prisma.InputJsonValue;
    }
    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        '수정할 필드가 없습니다. display_name, icon, schema 중 하나 이상을 보내세요.',
      );
    }

    const updated = await this.prisma.collection.update({ where: { name }, data });
    this.events.emit({ type: 'collection_updated', collection: name });
    return this.toCollectionDto(updated);
  }

  async remove(name: string): Promise<{ name: string; deleted: true }> {
    await this.findRowOrThrow(name);
    await this.prisma.collection.delete({ where: { name } }); // 아이템은 onDelete: Cascade
    this.events.emit({ type: 'collection_deleted', collection: name });
    return { name, deleted: true };
  }

  // ── 아이템 CRUD ────────────────────────────────────────────────────────────

  async createItems(name: string, body: unknown): Promise<{ count: number; items: ItemDto[] }> {
    const row = await this.findRowOrThrow(name);
    const schema = row.schema as unknown as CollectionSchema;

    const list = Array.isArray(body) ? body : [body];
    if (list.length === 0) {
      throw new BadRequestException('빈 배열입니다. 최소 1개의 아이템 객체를 보내세요.');
    }
    const validated = list.map((item, i) =>
      validateItemData(item, schema, Array.isArray(body) ? `items[${i}]` : 'data'),
    );

    const created = await this.prisma.$transaction(
      validated.map((data) =>
        this.prisma.collectionItem.create({
          data: {
            collection: name,
            data: data as Prisma.InputJsonValue,
            ownerId: this.ownerId,
          },
        }),
      ),
    );
    this.events.emit({ type: 'items_created', collection: name, count: created.length });
    return { count: created.length, items: created.map((r) => this.toItemDto(r)) };
  }

  async listItems(
    name: string,
    query: Record<string, string | undefined>,
  ): Promise<{ total: number; limit: number; offset: number; items: ItemDto[] }> {
    const row = await this.findRowOrThrow(name);
    const schema = row.schema as unknown as CollectionSchema;

    const limit = Math.min(Math.max(parseInt(query.limit ?? '50', 10) || 50, 1), 500);
    const offset = Math.max(parseInt(query.offset ?? '0', 10) || 0, 0);
    const order: 'asc' | 'desc' = query.order === 'asc' ? 'asc' : 'desc';
    const sort = query.sort ?? 'created_at';
    const q = query.q?.trim();

    const schemaKeys = schema.fields.map((f) => f.key);
    const sortable = [...META_SORT_KEYS, ...schemaKeys];
    if (!sortable.includes(sort)) {
      throw new BadRequestException({
        message: `sort "${sort}" 는 허용되지 않습니다. 허용 값: ${sortable.join(', ')}.`,
        error: 'BadRequest',
        details: { allowed_sort: sortable },
      });
    }

    // q(전문 검색)와 data key 정렬은 Prisma 쿼리 API 로 표현이 안 돼 raw SQL 사용.
    // sort 는 위 화이트리스트를 통과한 값만 오고, 식별자가 아닌 바인딩 파라미터로만
    // 들어가므로 인젝션 여지가 없다.
    const conds = [Prisma.sql`"collection" = ${name}`, Prisma.sql`"ownerId" = ${this.ownerId}`];
    if (q) {
      conds.push(Prisma.sql`"data"::text ILIKE ${'%' + q + '%'}`);
    }
    const where = Prisma.join(conds, ' AND ');

    // jsonb 값 정렬("data"->key)은 숫자는 숫자대로, 문자열은 사전순으로 비교된다.
    const orderExpr =
      sort === 'created_at'
        ? Prisma.sql`"createdAt"`
        : sort === 'updated_at'
          ? Prisma.sql`"updatedAt"`
          : Prisma.sql`"data"->(${sort}::text)`;
    const direction = order === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`;

    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<CollectionItem[]>(
        Prisma.sql`SELECT * FROM "collection_items" WHERE ${where} ORDER BY ${orderExpr} ${direction} NULLS LAST LIMIT ${limit} OFFSET ${offset}`,
      ),
      this.prisma.$queryRaw<{ count: number }[]>(
        Prisma.sql`SELECT COUNT(*)::int AS count FROM "collection_items" WHERE ${where}`,
      ),
    ]);

    return {
      total: countRows[0]?.count ?? 0,
      limit,
      offset,
      items: rows.map((r) => this.toItemDto(r)),
    };
  }

  async getItem(name: string, id: string): Promise<ItemDto> {
    await this.findRowOrThrow(name);
    const item = await this.prisma.collectionItem.findFirst({
      where: { id, collection: name, ownerId: this.ownerId },
    });
    if (!item) {
      throw new NotFoundException(`컬렉션 "${name}" 에 아이템 ${id} 가 없습니다.`);
    }
    return this.toItemDto(item);
  }

  async updateItem(name: string, id: string, body: unknown): Promise<ItemDto> {
    const row = await this.findRowOrThrow(name);
    const schema = row.schema as unknown as CollectionSchema;

    const item = await this.prisma.collectionItem.findFirst({
      where: { id, collection: name, ownerId: this.ownerId },
    });
    if (!item) {
      throw new NotFoundException(`컬렉션 "${name}" 에 아이템 ${id} 가 없습니다.`);
    }

    // 본문 = 부분 data 객체. 기존 data 에 병합한다.
    const patch = validateItemData(body, schema);
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException(
        `수정할 key 가 없습니다. 허용 key: ${schema.fields.map((f) => f.key).join(', ')}.`,
      );
    }
    const merged = { ...(item.data as Record<string, unknown>), ...patch };

    const updated = await this.prisma.collectionItem.update({
      where: { id },
      data: { data: merged as Prisma.InputJsonValue },
    });
    this.events.emit({ type: 'item_updated', collection: name, id });
    return this.toItemDto(updated);
  }

  async removeItem(name: string, id: string): Promise<{ id: string; deleted: true }> {
    await this.findRowOrThrow(name);
    const item = await this.prisma.collectionItem.findFirst({
      where: { id, collection: name, ownerId: this.ownerId },
    });
    if (!item) {
      throw new NotFoundException(`컬렉션 "${name}" 에 아이템 ${id} 가 없습니다.`);
    }
    await this.prisma.collectionItem.delete({ where: { id } });
    this.events.emit({ type: 'item_deleted', collection: name, id });
    return { id, deleted: true };
  }
}
