import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePlaceDto {
  @ApiProperty({ example: '스시 오마카세', description: '장소명' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: '맛집', description: '카테고리 (맛집/카페/데이트 등 자유 문자열)' })
  @IsString()
  @IsNotEmpty()
  category!: string;

  @ApiPropertyOptional({
    example: '37.5665,126.9780',
    description: '구글맵 검색어 또는 "위도,경도" (생략 시 name 으로 채움)',
  })
  @IsOptional()
  @IsString()
  query?: string;

  @ApiPropertyOptional({ example: '예약 필수', description: '메모 (선택)' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/photo.jpg',
    description: '이미지 URL (선택)',
  })
  @IsOptional()
  @IsString()
  image?: string;
}
