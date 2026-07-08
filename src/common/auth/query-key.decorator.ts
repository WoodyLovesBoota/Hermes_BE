import { SetMetadata } from '@nestjs/common';

export const ALLOW_QUERY_API_KEY = 'allowQueryApiKey';

/**
 * x-api-key 헤더 대신 ?key= 쿼리 파라미터 인증도 허용하는 핸들러 표시.
 *
 * 브라우저 EventSource 가 커스텀 헤더를 보낼 수 없어서 SSE(/api/events) 에만
 * 사용한다. 헤더가 있으면 헤더가 우선이다.
 */
export const AllowQueryApiKey = () => SetMetadata(ALLOW_QUERY_API_KEY, true);
