import { PartialType } from '@nestjs/swagger';
import { CreatePlaceDto } from './create-place.dto';

// PartialType: CreatePlaceDto 의 모든 필드를 선택(optional)으로 만든다.
// PATCH 부분 수정에 적합하며, Swagger 메타데이터도 함께 상속된다.
export class UpdatePlaceDto extends PartialType(CreatePlaceDto) {}
