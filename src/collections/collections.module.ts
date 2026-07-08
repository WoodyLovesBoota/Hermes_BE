import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { CollectionsController } from './collections.controller';
import { CollectionsService } from './collections.service';

@Module({
  imports: [EventsModule], // 변경 이벤트 브로드캐스트용
  controllers: [CollectionsController],
  providers: [CollectionsService],
})
export class CollectionsModule {}
