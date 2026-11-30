import { timingSafeEqual } from 'node:crypto';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from './public.decorator';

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
    // 헤더만 받는다. 키를 URL(?key=)로 받으면 접근 로그·프록시 로그에 남는다.
    // 브라우저 EventSource 는 웹의 Route Handler 가 서버에서 헤더를 붙여 대신 구독한다.
    const provided = request.headers['x-api-key'];

    const expected = this.config.get<string>('API_KEY');

    if (!expected) {
      // 서버 설정 누락. 환경변수 검증을 통과했다면 발생하지 않아야 한다.
      throw new UnauthorizedException('서버에 API_KEY 가 설정되지 않았습니다.');
    }
    if (typeof provided !== 'string' || !safeEqual(provided, expected)) {
      throw new UnauthorizedException('유효하지 않거나 누락된 x-api-key 헤더입니다.');
    }
    return true;
  }
}

/** 길이가 달라도 비교 시간이 값에 따라 달라지지 않게 한다. */
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
