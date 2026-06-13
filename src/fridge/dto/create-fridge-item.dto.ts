import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateFridgeItemDto {
  @ApiProperty({ example: '대파', description: '재료명' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({
    example: '🥬',
    description: '이모지 아이콘 (텍스트 형식, 예: "🍉")',
  })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  icon?: string;

  @ApiPropertyOptional({
    example: '2개',
    description: '수량/양 (자유 표현: "2개", "500g", "반 통")',
  })
  @IsOptional()
  @IsString()
  quantity?: string;

  @ApiPropertyOptional({
    example: '야채',
    description: '분류 (야채/육류/유제품/양념 등)',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    example: '2026-06-15T00:00:00.000Z',
    description: '유통기한 (ISO 8601 날짜 문자열)',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ example: '찌개용', description: '메모' })
  @IsOptional()
  @IsString()
  note?: string;
}
