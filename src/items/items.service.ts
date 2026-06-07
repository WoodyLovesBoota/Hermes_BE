import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { resolveOwnerId } from '../common/owner/owner.util';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { QueryItemDto } from './dto/query-item.dto';

/**
 * 레퍼런스 CRUD 서비스.
 * 이후 스킬 모듈(장바구니/스케줄/식단)은 이 구조를 복붙해서
 * 모델명/DTO/필터만 바꾸면 된다.
 *
 * 모든 쿼리는 ownerId 로 스코프된다 (단일 사용자지만 멀티유저 확장 대비).
 */
@Injectable()
export class ItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get ownerId(): string {
    return resolveOwnerId(this.config);
  }

  async create(dto: CreateItemDto) {
    return this.prisma.item.create({
      data: { ...dto, ownerId: this.ownerId },
    });
  }

  async findAll(query: QueryItemDto) {
    const { name, skip, take } = query;
    return this.prisma.item.findMany({
      where: {
        ownerId: this.ownerId,
        ...(name ? { name: { contains: name, mode: 'insensitive' } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip: skip ?? 0,
      take: take ?? 50,
    });
  }

  async findOne(id: string) {
    // ownerId 로도 스코프해서 다른 소유자 레코드 접근을 차단.
    const item = await this.prisma.item.findFirst({
      where: { id, ownerId: this.ownerId },
    });
    if (!item) {
      throw new NotFoundException(`Item ${id} 를 찾을 수 없습니다.`);
    }
    return item;
  }

  async update(id: string, dto: UpdateItemDto) {
    await this.findOne(id); // 존재 + 소유권 확인
    return this.prisma.item.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id); // 존재 + 소유권 확인
    await this.prisma.item.delete({ where: { id } });
    return { id, deleted: true };
  }
}
