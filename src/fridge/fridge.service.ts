import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { resolveOwnerId } from '../common/owner/owner.util';
import { CreateFridgeItemDto } from './dto/create-fridge-item.dto';
import { UpdateFridgeItemDto } from './dto/update-fridge-item.dto';
import { QueryFridgeItemDto } from './dto/query-fridge-item.dto';

/**
 * 냉장고 재고 서비스. CartItem / Place / FoodLog CRUD 와 동일한 구조.
 * 모든 쿼리는 ownerId 로 스코프된다 (단일 사용자지만 멀티유저 확장 대비).
 *
 * expiresAt 은 ISO 문자열로 들어와 DateTime 으로 변환해 저장한다.
 */
@Injectable()
export class FridgeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get ownerId(): string {
    return resolveOwnerId(this.config);
  }

  async create(dto: CreateFridgeItemDto) {
    return this.prisma.fridgeItem.create({
      data: {
        ...dto,
        // ISO 문자열 → DateTime. 없으면 컬럼은 null.
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        ownerId: this.ownerId,
      },
    });
  }

  async findAll(query: QueryFridgeItemDto) {
    const { name, category, expiringBefore, skip, take } = query;
    return this.prisma.fridgeItem.findMany({
      where: {
        ownerId: this.ownerId,
        ...(name ? { name: { contains: name, mode: 'insensitive' } } : {}),
        ...(category ? { category } : {}),
        // 유통기한이 이 날짜 이전인 항목만 (expiresAt 이 null 이면 자동 제외).
        ...(expiringBefore ? { expiresAt: { lte: new Date(expiringBefore) } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip: skip ?? 0,
      take: take ?? 100,
    });
  }

  async findOne(id: string) {
    // ownerId 로도 스코프해서 다른 소유자 레코드 접근을 차단.
    const item = await this.prisma.fridgeItem.findFirst({
      where: { id, ownerId: this.ownerId },
    });
    if (!item) {
      throw new NotFoundException(`냉장고 재고 ${id} 를 찾을 수 없습니다.`);
    }
    return item;
  }

  async update(id: string, dto: UpdateFridgeItemDto) {
    await this.findOne(id); // 존재 + 소유권 확인
    return this.prisma.fridgeItem.update({
      where: { id },
      data: {
        ...dto,
        // expiresAt 이 전달된 경우에만 DateTime 으로 변환해 덮어쓴다.
        ...(dto.expiresAt ? { expiresAt: new Date(dto.expiresAt) } : {}),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id); // 존재 + 소유권 확인
    await this.prisma.fridgeItem.delete({ where: { id } });
    return { id, deleted: true };
  }
}
