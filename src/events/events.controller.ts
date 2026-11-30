import { Controller, Get, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { EventsService } from './events.service';

/**
 * GET /api/events — SSE 스트림.
 *
 * NestJS 의 @Sse() 대신 raw Response 를 쓰는 이유: 스펙이 요구하는 정확한
 * 프레임 형식(event: change / 코멘트 keep-alive ": ping")을 직접 제어하기 위함.
 *
 * 인증은 다른 엔드포인트와 같이 x-api-key 헤더로만 받는다. 브라우저 EventSource 는
 * 헤더를 못 보내므로 웹 앱의 Route Handler 가 서버에서 헤더를 붙여 대신 구독한다.
 */
@ApiTags('events')
@ApiSecurity('x-api-key')
@Controller('api')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get('events')
  @ApiOperation({ summary: '변경 이벤트 SSE 스트림 (x-api-key 헤더 인증)' })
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
