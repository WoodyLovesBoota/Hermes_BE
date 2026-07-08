import { Controller, Get, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AllowQueryApiKey } from '../common/auth/query-key.decorator';
import { EventsService } from './events.service';

/**
 * GET /api/events — SSE 스트림.
 *
 * NestJS 의 @Sse() 대신 raw Response 를 쓰는 이유: 스펙이 요구하는 정확한
 * 프레임 형식(event: change / 코멘트 keep-alive ": ping")을 직접 제어하기 위함.
 *
 * 브라우저 EventSource 는 커스텀 헤더를 못 보내므로 이 엔드포인트만
 * ?key= 쿼리 파라미터 인증을 함께 허용한다 (@AllowQueryApiKey).
 */
@ApiTags('events')
@ApiSecurity('x-api-key')
@Controller('api')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get('events')
  @AllowQueryApiKey()
  @ApiOperation({ summary: '변경 이벤트 SSE 스트림 (헤더 또는 ?key= 인증)' })
  stream(@Req() req: Request, @Res() res: Response): void {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    // 리버스 프록시(nginx 등) 응답 버퍼링 방지.
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    this.events.subscribe(res);
    req.on('close', () => this.events.unsubscribe(res));
  }
}
