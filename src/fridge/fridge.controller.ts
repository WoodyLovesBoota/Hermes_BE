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
import { FridgeService } from './fridge.service';
import { CreateFridgeItemDto } from './dto/create-fridge-item.dto';
import { UpdateFridgeItemDto } from './dto/update-fridge-item.dto';
import { QueryFridgeItemDto } from './dto/query-fridge-item.dto';

/**
 * 냉장고 재고 CRUD 컨트롤러.
 *   GET    /fridge        목록 (필터/페이지네이션)
 *   GET    /fridge/:id    단건
 *   POST   /fridge        생성
 *   PATCH  /fridge/:id    수정
 *   DELETE /fridge/:id    삭제
 *
 * @ApiSecurity('x-api-key') 는 Swagger UI 에 인증이 필요함을 표시한다
 * (실제 인증은 전역 ApiKeyGuard 가 처리).
 */
@ApiTags('fridge')
@ApiSecurity('x-api-key')
@Controller('fridge')
export class FridgeController {
  constructor(private readonly fridge: FridgeService) {}

  @Post()
  @ApiOperation({ summary: '냉장고 재고 생성' })
  create(@Body() dto: CreateFridgeItemDto) {
    return this.fridge.create(dto);
  }

  @Get()
  @ApiOperation({ summary: '냉장고 재고 목록 조회 (필터/페이지네이션)' })
  findAll(@Query() query: QueryFridgeItemDto) {
    return this.fridge.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '냉장고 재고 단건 조회' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.fridge.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '냉장고 재고 수정 (부분 업데이트)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFridgeItemDto) {
    return this.fridge.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '냉장고 재고 삭제' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.fridge.remove(id);
  }
}
