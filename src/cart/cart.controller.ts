import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { CartService } from './cart.service';
import { CreateCartItemDto } from './dto/create-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { QueryCartItemDto } from './dto/query-cart-item.dto';

/**
 * 장바구니 CRUD 컨트롤러.
 *   GET    /cart        목록 (필터/페이지네이션)
 *   GET    /cart/:id    단건
 *   POST   /cart        생성
 *   PATCH  /cart/:id    수정
 *   DELETE /cart/:id    삭제
 *
 * @ApiSecurity('x-api-key') 는 Swagger UI 에 인증이 필요함을 표시한다
 * (실제 인증은 전역 ApiKeyGuard 가 처리).
 */
@ApiTags('cart')
@ApiSecurity('x-api-key')
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Post()
  @ApiOperation({ summary: '장바구니 항목 생성' })
  create(@Body() dto: CreateCartItemDto) {
    return this.cart.create(dto);
  }

  @Get()
  @ApiOperation({ summary: '장바구니 목록 조회 (필터/페이지네이션)' })
  findAll(@Query() query: QueryCartItemDto) {
    return this.cart.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '장바구니 항목 단건 조회' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cart.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '장바구니 항목 수정 (부분 업데이트)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCartItemDto) {
    return this.cart.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '장바구니 항목 삭제' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.cart.remove(id);
  }
}
