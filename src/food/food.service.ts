import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { resolveOwnerId } from '../common/owner/owner.util';
import { CreateFoodLogDto } from './dto/create-food-log.dto';
import { UpdateFoodLogDto } from './dto/update-food-log.dto';
import { QueryFoodLogDto } from './dto/query-food-log.dto';

/**
 * 식단 기록 서비스. CartItem / Place CRUD 와 동일한 구조.
 * 모든 쿼리는 ownerId 로 스코프된다 (단일 사용자지만 멀티유저 확장 대비).
 *
 * 정렬만 다른 모듈과 반대로 createdAt asc — 식단은 먹은 순서대로 보는 게 자연스럽다.
 */
@Injectable()
export class FoodService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get ownerId(): string {
    return resolveOwnerId(this.config);
  }

  async create(dto: CreateFoodLogDto) {
    return this.prisma.foodLog.create({
      data: { ...dto, ownerId: this.ownerId },
    });
  }

  async findAll(query: QueryFoodLogDto) {
    const { date, food, skip, take } = query;
    return this.prisma.foodLog.findMany({
      where: {
        ownerId: this.ownerId,
        ...(date ? { loggedDate: date } : {}),
        ...(food ? { food: { contains: food, mode: 'insensitive' } } : {}),
      },
      // 식단은 먹은 시간 순서대로 보이게 createdAt asc (다른 모듈은 desc).
      orderBy: { createdAt: 'asc' },
      skip: skip ?? 0,
      take: take ?? 200,
    });
  }

  async findOne(id: string) {
    // ownerId 로도 스코프해서 다른 소유자 레코드 접근을 차단.
    const log = await this.prisma.foodLog.findFirst({
      where: { id, ownerId: this.ownerId },
    });
    if (!log) {
      throw new NotFoundException(`식단 기록 ${id} 를 찾을 수 없습니다.`);
    }
    return log;
  }

  async update(id: string, dto: UpdateFoodLogDto) {
    await this.findOne(id); // 존재 + 소유권 확인
    return this.prisma.foodLog.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id); // 존재 + 소유권 확인
    await this.prisma.foodLog.delete({ where: { id } });
    return { id, deleted: true };
  }
}
