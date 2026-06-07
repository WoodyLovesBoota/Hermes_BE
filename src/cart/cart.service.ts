import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { resolveOwnerId } from '../common/owner/owner.util';
import { CreateCartItemDto } from './dto/create-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { QueryCartItemDto } from './dto/query-cart-item.dto';

/**
 * 장바구니 서비스. Item 레퍼런스 CRUD 와 동일한 구조.
 * 모든 쿼리는 ownerId 로 스코프된다 (단일 사용자지만 멀티유저 확장 대비).
 */
@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get ownerId(): string {
    return resolveOwnerId(this.config);
  }

  async create(dto: CreateCartItemDto) {
    return this.prisma.cartItem.create({
      data: { ...dto, ownerId: this.ownerId },
    });
  }

  async findAll(query: QueryCartItemDto) {
    const { name, checked, skip, take } = query;
    return this.prisma.cartItem.findMany({
      where: {
        ownerId: this.ownerId,
        ...(name ? { name: { contains: name, mode: 'insensitive' } } : {}),
        ...(checked !== undefined ? { checked } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip: skip ?? 0,
      take: take ?? 50,
    });
  }

  async findOne(id: string) {
    // ownerId 로도 스코프해서 다른 소유자 레코드 접근을 차단.
    const item = await this.prisma.cartItem.findFirst({
      where: { id, ownerId: this.ownerId },
    });
    if (!item) {
      throw new NotFoundException(`장바구니 항목 ${id} 를 찾을 수 없습니다.`);
    }
    return item;
  }

  async update(id: string, dto: UpdateCartItemDto) {
    await this.findOne(id); // 존재 + 소유권 확인
    return this.prisma.cartItem.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id); // 존재 + 소유권 확인
    await this.prisma.cartItem.delete({ where: { id } });
    return { id, deleted: true };
  }
}
