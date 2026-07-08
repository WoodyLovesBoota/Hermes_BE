import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService], // CollectionsModule 이 변경 이벤트를 emit 할 때 사용
})
export class EventsModule {}
