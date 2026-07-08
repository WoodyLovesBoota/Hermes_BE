import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Response } from 'express';

/** SSE 로 브로드캐스트되는 변경 이벤트. data 라인의 JSON 페이로드가 된다. */
export interface ChangeEvent {
  type:
    | 'collection_created'
    | 'collection_updated'
    | 'collection_deleted'
    | 'items_created'
    | 'item_updated'
    | 'item_deleted';
  collection: string;
  count?: number;
  id?: string;
}

/**
 * 인메모리 SSE 브로드캐스터.
 *
 * 단일 프로세스 · 단일 사용자 전제라 외부 pub/sub 없이 연결된 Response 집합에
 * 직접 write 한다. 컬렉션/아이템 변경 시 도메인 서비스가 emit() 을 호출하면
 * 열려 있는 모든 스트림에 "event: change" 가 push 되고, 프론트는 이를 받아
 * 탭 추가/제거·목록 리페치를 수행한다.
 *
 * 15초마다 코멘트(": ping")를 보내 프록시/브라우저의 유휴 타임아웃을 막는다.
 */
@Injectable()
export class EventsService implements OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name);
  private readonly clients = new Set<Response>();
  private readonly keepAlive = setInterval(() => this.ping(), 15_000);

  subscribe(res: Response): void {
    this.clients.add(res);
    res.write(': connected\n\n');
    this.logger.log(`SSE 구독 시작 (현재 ${this.clients.size}명)`);
  }

  unsubscribe(res: Response): void {
    this.clients.delete(res);
    this.logger.log(`SSE 구독 종료 (현재 ${this.clients.size}명)`);
  }

  emit(event: ChangeEvent): void {
    const frame = `event: change\ndata: ${JSON.stringify(event)}\n\n`;
    for (const client of this.clients) {
      client.write(frame);
    }
  }

  private ping(): void {
    for (const client of this.clients) {
      client.write(': ping\n\n');
    }
  }

  onModuleDestroy(): void {
    clearInterval(this.keepAlive);
    for (const client of this.clients) {
      client.end();
    }
    this.clients.clear();
  }
}
