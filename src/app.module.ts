import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { validateEnv } from './config/env.validation';
import { ApiKeyGuard } from './common/auth/api-key.guard';
import { PrismaModule } from './prisma/prisma.module';
import { HealthController } from './health/health.controller';
import { ItemsModule } from './items/items.module';
import { CartModule } from './cart/cart.module';
import { PlacesModule } from './places/places.module';
import { FoodModule } from './food/food.module';
import { FridgeModule } from './fridge/fridge.module';
import { BriefingModule } from './briefing/briefing.module';
import { CollectionsModule } from './collections/collections.module';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    // .env 로드 + 부팅 시점에 필수 환경변수 검증.
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    ItemsModule,
    CartModule,
    PlacesModule,
    FoodModule,
    FridgeModule,
    BriefingModule,
    // 제네릭 컬렉션 API + SSE — 에이전트가 런타임에 등록하는 동적 스킬 데이터.
    CollectionsModule,
    EventsModule,
  ],
  controllers: [HealthController],
  providers: [
    // 전역 API Key 가드.
    // 교체 가능 설계: 추후 Supabase Auth로 바꾸려면 이 useClass만
    // SupabaseAuthGuard 등으로 교체하면 전체 인증 방식이 바뀐다.
    // @Public() 데코레이터가 붙은 핸들러(health 등)는 인증을 건너뛴다.
    { provide: APP_GUARD, useClass: ApiKeyGuard },
  ],
})
export class AppModule {}
