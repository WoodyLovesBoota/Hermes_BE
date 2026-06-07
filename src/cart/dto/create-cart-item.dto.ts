import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateCartItemDto {
  @ApiProperty({ example: '우유', description: '상품명' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: '저지방 1L', description: '메모 (선택)' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({ example: 2, default: 1, description: '수량 (기본 1)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  quantity?: number;

  @ApiPropertyOptional({ example: 2500, description: '단가(원, 선택)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  price?: number;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: '구매 체크 여부 (기본 false)',
  })
  @IsOptional()
  @IsBoolean()
  checked?: boolean;
}
