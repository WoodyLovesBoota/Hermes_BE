import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/auth/public.decorator';

@ApiTags('health')
@Controller()
export class HealthController {
  @Public()
  @Get('health')
  @ApiOperation({ summary: '헬스체크 (인증 불필요)' })
  check() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  // 컬렉션 API 규약(/api/*) 쪽 별칭. 동작은 /health 와 동일하다.
  @Public()
  @Get('api/health')
  @ApiOperation({ summary: '헬스체크 별칭 (인증 불필요)' })
  checkApi() {
    return this.check();
  }
}
