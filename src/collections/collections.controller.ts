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
import { CollectionsService } from './collections.service';

/**
 * 제네릭 컬렉션 API — 에이전트가 런타임에 등록하는 동적 데이터 저장소.
 *   POST   /api/collections                  컬렉션 생성 (중복 시 409 + 기존 정보)
 *   GET    /api/collections                  전체 목록 (schema 포함, 생성순)
 *   GET    /api/collections/:name            단건
 *   PATCH  /api/collections/:name            display_name/icon/schema 수정 (필드 추가만)
 *   DELETE /api/collections/:name            컬렉션 + 아이템 삭제
 *   POST   /api/collections/:name/items      아이템 생성 (단건 객체 또는 배열)
 *   GET    /api/collections/:name/items      목록 (?limit=&offset=&sort=&order=&q=)
 *   GET    /api/collections/:name/items/:id  아이템 단건 (스텝 뷰 상세 화면용)
 *   PATCH  /api/collections/:name/items/:id  부분 수정 (본문 = 부분 data 객체)
 *   DELETE /api/collections/:name/items/:id  삭제
 *
 * 본문 검증은 DTO 클래스 대신 서비스 레이어에서 수동으로 한다 — schema/data 가
 * 자유형 JSON 이고, 에이전트가 스스로 고칠 수 있는 에러 메시지(허용 목록 포함)를
 * 만들어야 하기 때문. (@Body() 타입이 클래스가 아니면 전역 ValidationPipe 는
 * 검증을 건너뛴다.)
 */
@ApiTags('collections')
@ApiSecurity('x-api-key')
@Controller('api/collections')
export class CollectionsController {
  constructor(private readonly collections: CollectionsService) {}

  @Post()
  @ApiOperation({ summary: '컬렉션 생성 (이미 존재하면 409 + 기존 정보)' })
  create(@Body() body: unknown) {
    return this.collections.create(body);
  }

  @Get()
  @ApiOperation({ summary: '컬렉션 전체 목록 (schema 포함)' })
  findAll() {
    return this.collections.findAll();
  }

  @Get(':name')
  @ApiOperation({ summary: '컬렉션 단건 조회' })
  findOne(@Param('name') name: string) {
    return this.collections.findOne(name);
  }

  @Patch(':name')
  @ApiOperation({ summary: '컬렉션 수정 (스키마는 필드 추가만 허용)' })
  update(@Param('name') name: string, @Body() body: unknown) {
    return this.collections.update(name, body);
  }

  @Delete(':name')
  @ApiOperation({ summary: '컬렉션 + 아이템 전체 삭제' })
  remove(@Param('name') name: string) {
    return this.collections.remove(name);
  }

  @Post(':name/items')
  @ApiOperation({ summary: '아이템 생성 (단건 객체 또는 배열)' })
  createItems(@Param('name') name: string, @Body() body: unknown) {
    return this.collections.createItems(name, body);
  }

  @Get(':name/items')
  @ApiOperation({ summary: '아이템 목록 (?limit=&offset=&sort=&order=&q=)' })
  listItems(@Param('name') name: string, @Query() query: Record<string, string | undefined>) {
    return this.collections.listItems(name, query);
  }

  @Get(':name/items/:id')
  @ApiOperation({ summary: '아이템 단건 조회' })
  getItem(@Param('name') name: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.collections.getItem(name, id);
  }

  @Patch(':name/items/:id')
  @ApiOperation({ summary: '아이템 부분 수정 (본문 = 부분 data 객체)' })
  updateItem(
    @Param('name') name: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    return this.collections.updateItem(name, id, body);
  }

  @Delete(':name/items/:id')
  @ApiOperation({ summary: '아이템 삭제' })
  removeItem(@Param('name') name: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.collections.removeItem(name, id);
  }
}
