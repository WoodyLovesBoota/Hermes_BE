import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateItemDto {
  @ApiProperty({ example: '우유', description: '항목 이름' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: '저지방', description: '메모 (선택)' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({ example: 2, default: 1, description: '수량 (기본 1)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  quantity?: number;
}
