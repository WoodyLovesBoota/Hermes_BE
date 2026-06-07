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
import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { QueryItemDto } from './dto/query-item.dto';

/**
 * 레퍼런스 CRUD 컨트롤러 — REST 규약 템플릿.
 *   GET    /items        목록 (필터/페이지네이션)
 *   GET    /items/:id    단건
 *   POST   /items        생성
 *   PATCH  /items/:id    수정
 *   DELETE /items/:id    삭제
 *
 * @ApiSecurity('x-api-key') 는 Swagger UI 에 인증이 필요함을 표시한다
 * (실제 인증은 전역 ApiKeyGuard 가 처리).
 */
@ApiTags('items')
@ApiSecurity('x-api-key')
@Controller('items')
export class ItemsController {
  constructor(private readonly items: ItemsService) {}

  @Post()
  @ApiOperation({ summary: '항목 생성' })
  create(@Body() dto: CreateItemDto) {
    return this.items.create(dto);
  }

  @Get()
  @ApiOperation({ summary: '항목 목록 조회 (필터/페이지네이션)' })
  findAll(@Query() query: QueryItemDto) {
    return this.items.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '항목 단건 조회' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.items.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '항목 수정 (부분 업데이트)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateItemDto) {
    return this.items.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '항목 삭제' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.items.remove(id);
  }
}
