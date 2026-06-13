import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { resolveOwnerId } from '../common/owner/owner.util';
import { UpsertBriefingDto } from './dto/upsert-briefing.dto';
import { UpdateBriefingDto } from './dto/update-briefing.dto';
import { normalizeBriefing } from './briefing.normalize';

/**
 * 모닝 브리핑 서비스 — 다른 모듈과 달리 목록 CRUD 가 아니라 사용자당 단일 스냅샷.
 *
 * 흐름:
 *   - 에이전트가 외부 데이터(날씨/환율/뉴스/일정/단백질)를 모아 PUT 으로 통째로 저장.
 *   - 프론트는 GET 으로 정규화된 전체 형태를 읽어 그대로 렌더.
 *
 * 모든 쿼리는 ownerId 로 스코프된다 (단일 사용자지만 멀티유저 확장 대비).
 */
@Injectable()
export class BriefingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get ownerId(): string {
    return resolveOwnerId(this.config);
  }

  // JSON 컬럼에 DTO 객체(plain object)를 그대로 저장하기 위한 캐스팅 헬퍼.
  private json(value: unknown): Prisma.InputJsonValue {
    return value as unknown as Prisma.InputJsonValue;
  }

  /** GET /briefing — 항상 완전한 형태로 반환 (저장 전이면 빈 스켈레톤). */
  async get() {
    const row = await this.prisma.briefing.findUnique({
      where: { ownerId: this.ownerId },
    });
    return normalizeBriefing(row);
  }

  /** PUT /briefing — 전체 스냅샷 upsert (에이전트가 매일 아침 갱신). */
  async upsert(dto: UpsertBriefingDto) {
    const data = {
      weather: this.json(dto.weather),
      rain: this.json(dto.rain),
      schedule: this.json(dto.schedule),
      protein: this.json(dto.protein),
      fx: this.json(dto.fx),
      news: this.json(dto.news),
    };
    const row = await this.prisma.briefing.upsert({
      where: { ownerId: this.ownerId },
      create: { ...data, ownerId: this.ownerId },
      update: data,
    });
    return normalizeBriefing(row);
  }

  /** PATCH /briefing — 제공된 섹션만 갱신. 스냅샷이 없으면 기본 스켈레톤 위에 병합해 생성. */
  async patch(dto: UpdateBriefingDto) {
    // 제공된 섹션만 추린다 (undefined 인 키는 건드리지 않음).
    const patch: Prisma.BriefingUpdateInput = {};
    for (const key of ['weather', 'rain', 'schedule', 'protein', 'fx', 'news'] as const) {
      const value = dto[key];
      if (value !== undefined) {
        patch[key] = this.json(value);
      }
    }

    const existing = await this.prisma.briefing.findUnique({
      where: { ownerId: this.ownerId },
    });

    if (existing) {
      const row = await this.prisma.briefing.update({
        where: { ownerId: this.ownerId },
        data: patch,
      });
      return normalizeBriefing(row);
    }

    // 스냅샷이 아직 없으면 빈 스켈레톤(=normalizeBriefing(null))을 기반으로 채워 생성.
    const base = normalizeBriefing(null);
    const row = await this.prisma.briefing.create({
      data: {
        weather: this.json(patch.weather ?? base.weather),
        rain: this.json(patch.rain ?? base.rain),
        schedule: this.json(patch.schedule ?? base.schedule),
        protein: this.json(patch.protein ?? base.protein),
        fx: this.json(patch.fx ?? base.fx),
        news: this.json(patch.news ?? base.news),
        ownerId: this.ownerId,
      },
    });
    return normalizeBriefing(row);
  }
}
