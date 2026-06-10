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
import { FoodService } from './food.service';
import { CreateFoodLogDto } from './dto/create-food-log.dto';
import { UpdateFoodLogDto } from './dto/update-food-log.dto';
import { QueryFoodLogDto } from './dto/query-food-log.dto';

/**
 * 식단 기록 CRUD 컨트롤러.
 *   GET    /food        목록 (필터/페이지네이션)
 *   GET    /food/:id    단건
 *   POST   /food        생성
 *   PATCH  /food/:id    수정
 *   DELETE /food/:id    삭제
 *
 * @ApiSecurity('x-api-key') 는 Swagger UI 에 인증이 필요함을 표시한다
 * (실제 인증은 전역 ApiKeyGuard 가 처리).
 */
@ApiTags('food')
@ApiSecurity('x-api-key')
@Controller('food')
export class FoodController {
  constructor(private readonly food: FoodService) {}

  @Post()
  @ApiOperation({ summary: '식단 기록 생성' })
  create(@Body() dto: CreateFoodLogDto) {
    return this.food.create(dto);
  }

  @Get()
  @ApiOperation({ summary: '식단 목록 조회 (필터/페이지네이션, 먹은 순서대로)' })
  findAll(@Query() query: QueryFoodLogDto) {
    return this.food.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '식단 기록 단건 조회' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.food.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '식단 기록 수정 (부분 업데이트)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFoodLogDto) {
    return this.food.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '식단 기록 삭제' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.food.remove(id);
  }
}
