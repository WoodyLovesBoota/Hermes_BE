import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

/**
 * GET /places 목록 조회용 쿼리 필터.
 * 이름 부분검색 + 카테고리 정확 일치 필터 + 페이지네이션.
 */
export class QueryPlaceDto {
  @ApiPropertyOptional({ description: '장소명 부분검색 (대소문자 무시)' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '카테고리 정확 일치 필터' })
  @IsOptional()
  @IsString()
  category?: string;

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
