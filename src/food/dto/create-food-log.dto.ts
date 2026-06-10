import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, Matches, Min } from 'class-validator';

export class CreateFoodLogDto {
  @ApiProperty({ example: '현미밥', description: '음식명' })
  @IsString()
  @IsNotEmpty()
  food!: string;

  @ApiProperty({ example: 45.5, description: '탄수화물 g (>= 0)' })
  @IsNumber()
  @Min(0)
  carbs!: number;

  @ApiProperty({ example: 5.2, description: '단백질 g (>= 0)' })
  @IsNumber()
  @Min(0)
  protein!: number;

  @ApiProperty({ example: 1.1, description: '지방 g (>= 0)' })
  @IsNumber()
  @Min(0)
  fat!: number;

  @ApiProperty({ example: 220, description: '칼로리 (>= 0)' })
  @IsNumber()
  @Min(0)
  kcal!: number;

  @ApiProperty({
    example: '2026-06-08',
    description: '기록 날짜 "YYYY-MM-DD" (클라이언트 로컬 날짜)',
  })
  @IsString()
  @IsNotEmpty()
  // 클라이언트가 계산한 달력상의 날짜를 그대로 보관 (타임존 문제 회피).
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'loggedDate 는 "YYYY-MM-DD" 형식이어야 합니다.',
  })
  loggedDate!: string;
}
