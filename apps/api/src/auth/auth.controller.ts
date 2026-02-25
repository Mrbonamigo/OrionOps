import { Controller, Get, UseGuards } from '@nestjs/common';
import { Throttle, seconds } from '@nestjs/throttler';

import { BetterAuthGuard } from './guards/better-auth-guard';
import { CurrentUser } from '../common/decorators/current-user';
import type { AuthUser } from './types/auth-user';

@Controller('auth')
export class AuthController {
  @Get('health')
  health() {
    return { ok: true };
  }

  /**
   * Useful endpoint to validate session/cookie.
   * Even though it’s "read-only", it can be abused for session probing,
   * so we keep a reasonable limit.
   */
  @Get('me')
  @UseGuards(BetterAuthGuard)
  @Throttle({ default: { ttl: seconds(60), limit: 30 } })
  me(@CurrentUser() user: AuthUser) {
    return { user };
  }
}
