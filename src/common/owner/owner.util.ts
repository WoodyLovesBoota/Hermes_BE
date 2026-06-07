import { ConfigService } from '@nestjs/config';

/**
 * 단일 사용자 전제. 모든 레코드의 ownerId 는 .env 의 OWNER_ID 기본값으로 채운다.
 *
 * 멀티유저 확장 시:
 *   인증된 사용자 컨텍스트(예: Supabase Auth 의 user id)에서 ownerId 를
 *   가져오도록 이 헬퍼만 교체하면, 각 서비스 코드는 그대로 둘 수 있다.
 */
export function resolveOwnerId(config: ConfigService): string {
  const ownerId = config.get<string>('OWNER_ID');
  if (!ownerId) {
    throw new Error('OWNER_ID 환경변수가 설정되지 않았습니다.');
  }
  return ownerId;
}
