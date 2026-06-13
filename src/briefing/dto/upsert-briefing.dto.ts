import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

/**
 * 모닝 브리핑 전체 스냅샷 DTO (PUT /briefing).
 *
 * 프론트가 GET /briefing 으로 받길 원하는 구조를 그대로 검증한다.
 * 에이전트(날씨/환율/뉴스/일정/단백질 수집 주체)가 이 형식으로 통째로 저장한다.
 *
 * 전역 ValidationPipe(whitelist + forbidNonWhitelisted)가 중첩 객체까지 적용되어,
 * 계약에 없는 키를 보내면 400 으로 거부된다 → 에이전트가 형식을 정확히 맞추게 강제.
 */

// 톤 제약: 일정/태그는 5종, 뉴스 그룹은 3종 (프론트 렌더 색상).
export const TAG_TONES = ['coral', 'blue', 'green', 'amber', 'grape'] as const;
export const NEWS_TONES = ['coral', 'blue', 'green'] as const;
export type TagTone = (typeof TAG_TONES)[number];
export type NewsTone = (typeof NEWS_TONES)[number];

// ── 날씨 ──────────────────────────────────────────────────────────────────────
export class WeatherHourDto {
  @ApiProperty({ example: '00:00', description: '24시간 "HH:MM"' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'time 은 "HH:MM" 24시간 형식이어야 합니다.' })
  time!: string;

  @ApiProperty({ example: '⛅' })
  @IsString()
  emoji!: string;

  @ApiProperty({ example: '부분적으로 흐림' })
  @IsString()
  condition!: string;

  @ApiProperty({ example: 26.4, description: '기온 ℃' })
  @IsNumber()
  temp!: number;

  @ApiProperty({ example: 11, description: '강수확률(%) 0~100' })
  @IsNumber()
  @Min(0)
  @Max(100)
  pop!: number;

  @ApiProperty({ example: false, description: '비 강조 셀 여부' })
  @IsBoolean()
  rain!: boolean;
}

export class WeatherDto {
  @ApiProperty({ example: '싱가포르', description: '지역명(표시용)' })
  @IsString()
  region!: string;

  @ApiProperty({ example: 27.1, description: '현재 기온 ℃' })
  @IsNumber()
  temp!: number;

  @ApiProperty({ example: '☁️', description: '날씨 이모지' })
  @IsString()
  emoji!: string;

  @ApiProperty({ example: '흐림', description: '현재 상태 텍스트' })
  @IsString()
  condition!: string;

  @ApiProperty({ example: 31.2, description: '최고기온 ℃' })
  @IsNumber()
  high!: number;

  @ApiProperty({ example: 24.0, description: '최저기온 ℃' })
  @IsNumber()
  low!: number;

  @ApiProperty({ example: 87, description: '습도(%) 0~100' })
  @IsNumber()
  @Min(0)
  @Max(100)
  humidity!: number;

  @ApiProperty({ type: [WeatherHourDto], description: '시간별 예보 (표시 순서대로)' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WeatherHourDto)
  hours!: WeatherHourDto[];
}

// ── 비 / 외출 참고 ─────────────────────────────────────────────────────────────
export class RainDto {
  @ApiProperty({ example: 80, description: '강수확률 배지(%) 0~100' })
  @IsNumber()
  @Min(0)
  @Max(100)
  pop!: number;

  @ApiPropertyOptional({
    example: '10:00~11:00',
    nullable: true,
    description: '비 집중 시간대 (없으면 null)',
  })
  @IsOptional()
  @IsString()
  peakWindow?: string | null;

  @ApiProperty({
    example: '오늘 비 예보가 강하니 우산 챙기는 게 좋겠다이',
    description: '조언 한 줄',
  })
  @IsString()
  advice!: string;
}

// ── 오늘 일정 ─────────────────────────────────────────────────────────────────
export class ScheduleTagDto {
  @ApiProperty({ example: '예약' })
  @IsString()
  label!: string;

  @ApiProperty({ enum: TAG_TONES, example: 'blue', description: 'coral|blue|green|amber|grape' })
  @IsIn(TAG_TONES as unknown as string[])
  tone!: TagTone;
}

export class ScheduleItemDto {
  @ApiProperty({ example: '🦷' })
  @IsString()
  emoji!: string;

  @ApiProperty({ example: '치과 예약' })
  @IsString()
  title!: string;

  @ApiProperty({ example: '14:00 · 강남', description: '"시각 · 장소" 완성된 한 줄' })
  @IsString()
  sub!: string;

  @ApiPropertyOptional({
    type: ScheduleTagDto,
    nullable: true,
    description: '태그 (없으면 생략/null)',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ScheduleTagDto)
  tag?: ScheduleTagDto | null;
}

// ── 단백질 현황 ───────────────────────────────────────────────────────────────
export class ProteinDto {
  @ApiProperty({ example: 120, description: '목표(g)' })
  @IsNumber()
  @Min(0)
  goal!: number;

  @ApiProperty({ example: 99.0, description: '섭취량(g)' })
  @IsNumber()
  @Min(0)
  intake!: number;

  @ApiProperty({ example: 21.0, description: '남은 양(g) — 초과 시 음수 가능' })
  @IsNumber()
  remaining!: number;

  @ApiProperty({ example: 82, description: '달성률(%) — 100 초과 가능' })
  @IsNumber()
  percent!: number;

  @ApiProperty({ example: '부족', description: '상태 라벨 ("부족"/"충분" 등)' })
  @IsString()
  status!: string;

  @ApiProperty({ example: '목표까지 단백질 21.0g 남았다이', description: '코칭 한 줄' })
  @IsString()
  coaching!: string;
}

// ── 환율 ──────────────────────────────────────────────────────────────────────
export class FxChangeDto {
  @ApiProperty({ example: 5.2, description: '변동액' })
  @IsNumber()
  amount!: number;

  @ApiProperty({ example: 0.44, description: '변동률(%)' })
  @IsNumber()
  percent!: number;

  @ApiProperty({ example: true, description: '상승 여부' })
  @IsBoolean()
  up!: boolean;
}

export class FxRateDto {
  @ApiProperty({ example: '🇸🇬', description: '국기 이모지' })
  @IsString()
  flag!: string;

  @ApiProperty({ example: 'SGD', description: '통화 코드' })
  @IsString()
  code!: string;

  @ApiProperty({ example: '싱가포르 SGD', description: '표시 이름' })
  @IsString()
  label!: string;

  @ApiProperty({ example: 1187, description: '기준통화 1단위당 환산값' })
  @IsNumber()
  rate!: number;

  @ApiPropertyOptional({
    type: FxChangeDto,
    nullable: true,
    description: '전일대비 (없으면 null)',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => FxChangeDto)
  change?: FxChangeDto | null;
}

export class FxDto {
  @ApiProperty({ example: 'KRW', description: '기준 통화 코드' })
  @IsString()
  base!: string;

  @ApiPropertyOptional({
    example: null,
    nullable: true,
    description: '갱신 시각 표시 문자열 (없으면 null)',
  })
  @IsOptional()
  @IsString()
  updatedAt?: string | null;

  @ApiProperty({ type: [FxRateDto], description: '통화 배열 (표시 순서대로)' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FxRateDto)
  rates!: FxRateDto[];
}

// ── 뉴스 ──────────────────────────────────────────────────────────────────────
export class NewsItemDto {
  @ApiProperty({ example: '정부 ‘민생회복 소비쿠폰’ 6월 첫 지급 시작', description: '헤드라인' })
  @IsString()
  headline!: string;

  @ApiProperty({ example: 'https://example.com/kr/1', description: '원문 링크' })
  @IsString()
  url!: string;
}

export class NewsGroupDto {
  @ApiProperty({ example: '🇰🇷 한국', description: '그룹 라벨' })
  @IsString()
  label!: string;

  @ApiProperty({ enum: NEWS_TONES, example: 'coral', description: 'coral|blue|green' })
  @IsIn(NEWS_TONES as unknown as string[])
  tone!: NewsTone;

  @ApiProperty({ type: [NewsItemDto], description: '헤드라인 배열 (표시 순서대로)' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NewsItemDto)
  items!: NewsItemDto[];
}

// ── 전체 스냅샷 ───────────────────────────────────────────────────────────────
export class UpsertBriefingDto {
  @ApiProperty({ type: WeatherDto })
  @IsObject()
  @ValidateNested()
  @Type(() => WeatherDto)
  weather!: WeatherDto;

  @ApiProperty({ type: RainDto })
  @IsObject()
  @ValidateNested()
  @Type(() => RainDto)
  rain!: RainDto;

  @ApiProperty({ type: [ScheduleItemDto], description: '오늘 일정 (없으면 빈 배열 [])' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScheduleItemDto)
  schedule!: ScheduleItemDto[];

  @ApiProperty({ type: ProteinDto })
  @IsObject()
  @ValidateNested()
  @Type(() => ProteinDto)
  protein!: ProteinDto;

  @ApiProperty({ type: FxDto })
  @IsObject()
  @ValidateNested()
  @Type(() => FxDto)
  fx!: FxDto;

  @ApiProperty({ type: [NewsGroupDto], description: '뉴스 그룹 (없으면 빈 배열 [])' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NewsGroupDto)
  news!: NewsGroupDto[];
}
