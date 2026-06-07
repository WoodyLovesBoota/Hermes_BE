import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * 전역 PrismaModule. @Global() 이므로 어느 모듈에서나 별도 import 없이
 * PrismaService 를 주입받을 수 있다.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
