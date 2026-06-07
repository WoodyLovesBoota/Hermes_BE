import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

/**
 * GET /items 목록 조회용 쿼리 필터.
 * 이후 스킬 모듈은 여기에 도메인별 필터(예: 날짜 범위, 상태 등)를 추가한다.
 */
export class QueryItemDto {
  @ApiPropertyOptional({ description: '이름 부분검색 (대소문자 무시)' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '건너뛸 개수 (페이지네이션)', default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skip?: number;

  @ApiPropertyOptional({ description: '가져올 개수 (페이지네이션)', default: 50, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  take?: number;
}
