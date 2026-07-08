import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from './public.decorator';
import { ALLOW_QUERY_API_KEY } from './query-key.decorator';

/**
 * x-api-key 헤더를 .env 의 API_KEY 와 대조하는 단순 인증 가드.
 *
 * 교체 가능 설계:
 *   app.module.ts 의 APP_GUARD useClass 를 다른 가드(예: 추후 SupabaseAuthGuard)로
 *   바꾸기만 하면 전체 인증 방식을 교체할 수 있다. 도메인 컨트롤러는 가드의 존재를
 *   알 필요가 없다.
 *
 * @Public() 데코레이터가 붙은 핸들러는 인증을 건너뛴다.
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    let provided = request.headers['x-api-key'];

    // @AllowQueryApiKey() 핸들러(SSE 등 커스텀 헤더를 못 보내는 클라이언트용)는
    // 헤더가 없을 때 ?key= 쿼리 파라미터를 대신 허용한다.
    const allowQueryKey = this.reflector.getAllAndOverride<boolean>(ALLOW_QUERY_API_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!provided && allowQueryKey && typeof request.query.key === 'string') {
      provided = request.query.key;
    }

    const expected = this.config.get<string>('API_KEY');

    if (!expected) {
      // 서버 설정 누락. 환경변수 검증을 통과했다면 발생하지 않아야 한다.
      throw new UnauthorizedException('서버에 API_KEY 가 설정되지 않았습니다.');
    }
    if (!provided || provided !== expected) {
      throw new UnauthorizedException('유효하지 않거나 누락된 x-api-key 헤더입니다.');
    }
    return true;
  }
}
