import { Body, Controller, Get, Patch, Put } from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { BriefingService } from './briefing.service';
import { UpsertBriefingDto } from './dto/upsert-briefing.dto';
import { UpdateBriefingDto } from './dto/update-briefing.dto';

/**
 * 모닝 브리핑 컨트롤러 — 사용자당 단일 스냅샷이라 목록/`:id` 가 없는 싱글톤 리소스.
 *   GET   /briefing   조회 (프론트 렌더용, 항상 완전한 형태)
 *   PUT   /briefing   전체 저장 (에이전트가 매일 아침 갱신)
 *   PATCH /briefing   일부 섹션만 갱신
 *
 * @ApiSecurity('x-api-key') 는 Swagger UI 표시용 (실제 인증은 전역 ApiKeyGuard).
 */
@ApiTags('briefing')
@ApiSecurity('x-api-key')
@Controller('briefing')
export class BriefingController {
  constructor(private readonly briefing: BriefingService) {}

  @Get()
  @ApiOperation({ summary: '모닝 브리핑 조회 (항상 완전한 Briefing 형태로 반환)' })
  get() {
    return this.briefing.get();
  }

  @Put()
  @ApiOperation({ summary: '모닝 브리핑 전체 저장 (upsert)' })
  upsert(@Body() dto: UpsertBriefingDto) {
    return this.briefing.upsert(dto);
  }

  @Patch()
  @ApiOperation({ summary: '모닝 브리핑 일부 섹션 갱신' })
  patch(@Body() dto: UpdateBriefingDto) {
    return this.briefing.patch(dto);
  }
}
