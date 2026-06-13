import { PartialType } from '@nestjs/swagger';
import { UpsertBriefingDto } from './upsert-briefing.dto';

// PATCH /briefing — 일부 섹션만 갱신.
// PartialType: UpsertBriefingDto 의 6개 섹션을 모두 선택(optional)으로 만든다.
// 제공된 섹션만 검증되고, 나머지는 기존 값/기본값이 유지된다.
export class UpdateBriefingDto extends PartialType(UpsertBriefingDto) {}
