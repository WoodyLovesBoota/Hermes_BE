import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * 이 데코레이터가 붙은 라우트는 전역 인증 가드(ApiKeyGuard)를 건너뛴다.
 * 예) 헬스체크 엔드포인트.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
