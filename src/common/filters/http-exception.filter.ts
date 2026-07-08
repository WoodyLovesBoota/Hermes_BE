import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * 전역 예외 필터 — 모든 에러 응답을 일관된 JSON 포맷으로 변환한다:
 *   { statusCode, error, message, path, timestamp }
 *
 * HttpException 은 상태코드/메시지를 그대로 보존하고,
 * 알 수 없는 에러는 500으로 묶어 내부 세부정보가 클라이언트로 새지 않게 한다
 * (대신 서버 로그에는 스택을 남긴다).
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] = 'Internal server error';
    let error = 'InternalServerError';
    let details: unknown;

    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
        error = exception.name;
      } else if (typeof res === 'object' && res !== null) {
        const body = res as Record<string, unknown>;
        message = (body.message as string | string[]) ?? exception.message;
        error = (body.error as string) ?? exception.name;
        // 구조화된 부가 정보(허용 key 목록, 409의 기존 리소스 등) 패스스루.
        // 클라이언트(에이전트)가 에러를 파싱해 스스로 요청을 고칠 수 있게 한다.
        details = body.details;
      }
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    }

    response.status(status).json({
      statusCode: status,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
      ...(details !== undefined ? { details } : {}),
    });
  }
}
