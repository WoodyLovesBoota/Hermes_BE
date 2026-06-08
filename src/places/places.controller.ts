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
import { PlacesService } from './places.service';
import { CreatePlaceDto } from './dto/create-place.dto';
import { UpdatePlaceDto } from './dto/update-place.dto';
import { QueryPlaceDto } from './dto/query-place.dto';

/**
 * 저장된 장소 CRUD 컨트롤러.
 *   GET    /places        목록 (필터/페이지네이션)
 *   GET    /places/:id    단건
 *   POST   /places        생성
 *   PATCH  /places/:id    수정
 *   DELETE /places/:id    삭제
 *
 * @ApiSecurity('x-api-key') 는 Swagger UI 에 인증이 필요함을 표시한다
 * (실제 인증은 전역 ApiKeyGuard 가 처리).
 */
@ApiTags('places')
@ApiSecurity('x-api-key')
@Controller('places')
export class PlacesController {
  constructor(private readonly places: PlacesService) {}

  @Post()
  @ApiOperation({ summary: '장소 생성' })
  create(@Body() dto: CreatePlaceDto) {
    return this.places.create(dto);
  }

  @Get()
  @ApiOperation({ summary: '장소 목록 조회 (필터/페이지네이션)' })
  findAll(@Query() query: QueryPlaceDto) {
    return this.places.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '장소 단건 조회' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.places.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '장소 수정 (부분 업데이트)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePlaceDto) {
    return this.places.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '장소 삭제' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.places.remove(id);
  }
}
