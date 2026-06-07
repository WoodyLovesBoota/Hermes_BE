import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/auth/public.decorator';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiOperation({ summary: '헬스체크 (인증 불필요)' })
  check() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
