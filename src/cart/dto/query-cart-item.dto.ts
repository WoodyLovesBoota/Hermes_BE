import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

/**
 * GET /cart 목록 조회용 쿼리 필터.
 * 이름 부분검색 + 구매 체크 여부 필터 + 페이지네이션.
 */
export class QueryCartItemDto {
  @ApiPropertyOptional({ description: '상품명 부분검색 (대소문자 무시)' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: '구매 체크 여부로 필터 (true/false)',
  })
  @IsOptional()
  // 쿼리스트링은 문자열로 들어오므로 'true'/'false' 를 boolean 으로 변환.
  // 값이 없으면 undefined 를 유지해 '필터 없음' 으로 둔다.
  @Transform(({ value }) =>
    value === undefined ? undefined : value === 'true' || value === true,
  )
  @IsBoolean()
  checked?: boolean;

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
