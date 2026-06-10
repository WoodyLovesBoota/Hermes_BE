import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';

/**
 * GET /food 목록 조회용 쿼리 필터.
 * 날짜 정확 일치 + 음식명 부분검색 + 페이지네이션.
 */
export class QueryFoodLogDto {
  @ApiPropertyOptional({
    description: '기록 날짜 "YYYY-MM-DD" 정확 일치 (그 날짜의 기록만)',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date 는 "YYYY-MM-DD" 형식이어야 합니다.',
  })
  date?: string;

  @ApiPropertyOptional({ description: '음식명 부분검색 (대소문자 무시)' })
  @IsOptional()
  @IsString()
  food?: string;

  @ApiPropertyOptional({ description: '건너뛸 개수 (페이지네이션)', default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skip?: number;

  @ApiPropertyOptional({ description: '가져올 개수 (페이지네이션)', default: 200, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  take?: number;
}
