import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { resolveOwnerId } from '../common/owner/owner.util';
import { CreatePlaceDto } from './dto/create-place.dto';
import { UpdatePlaceDto } from './dto/update-place.dto';
import { QueryPlaceDto } from './dto/query-place.dto';

/**
 * 저장된 장소 서비스. CartItem CRUD 와 동일한 구조.
 * 모든 쿼리는 ownerId 로 스코프된다 (단일 사용자지만 멀티유저 확장 대비).
 */
@Injectable()
export class PlacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get ownerId(): string {
    return resolveOwnerId(this.config);
  }

  async create(dto: CreatePlaceDto) {
    // query 미입력 시 name 값으로 채운다.
    const query = dto.query?.trim() ? dto.query : dto.name;
    return this.prisma.place.create({
      data: { ...dto, query, ownerId: this.ownerId },
    });
  }

  async findAll(query: QueryPlaceDto) {
    const { name, category, skip, take } = query;
    return this.prisma.place.findMany({
      where: {
        ownerId: this.ownerId,
        ...(name ? { name: { contains: name, mode: 'insensitive' } } : {}),
        ...(category ? { category } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip: skip ?? 0,
      take: take ?? 50,
    });
  }

  async findOne(id: string) {
    // ownerId 로도 스코프해서 다른 소유자 레코드 접근을 차단.
    const place = await this.prisma.place.findFirst({
      where: { id, ownerId: this.ownerId },
    });
    if (!place) {
      throw new NotFoundException(`장소 ${id} 를 찾을 수 없습니다.`);
    }
    return place;
  }

  async update(id: string, dto: UpdatePlaceDto) {
    await this.findOne(id); // 존재 + 소유권 확인
    return this.prisma.place.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id); // 존재 + 소유권 확인
    await this.prisma.place.delete({ where: { id } });
    return { id, deleted: true };
  }
}
