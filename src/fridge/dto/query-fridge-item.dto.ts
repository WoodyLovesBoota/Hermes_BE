import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Min } from 'class-validator';

/**
 * GET /fridge 목록 조회용 쿼리 필터.
 * 재료명 부분검색 + 분류 정확 일치 + 유통기한 임박 필터 + 페이지네이션.
 */
export class QueryFridgeItemDto {
  @ApiPropertyOptional({ description: '재료명 부분검색 (대소문자 무시)' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '분류 정확 일치 (야채/육류 등)' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    description: '이 날짜(ISO 8601) 이전 유통기한 항목만 (곧 상하는 것 조회용)',
  })
  @IsOptional()
  @IsDateString()
  expiringBefore?: string;

  @ApiPropertyOptional({ description: '건너뛸 개수 (페이지네이션)', default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skip?: number;

  @ApiPropertyOptional({ description: '가져올 개수 (페이지네이션)', default: 100, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  take?: number;
}
