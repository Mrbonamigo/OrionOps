import { Module } from '@nestjs/common';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { BetterAuthGuard } from './guards/better-auth-guard';

@Module({
  controllers: [AuthController],
  providers: [AuthService, BetterAuthGuard],
  exports: [BetterAuthGuard],
})
export class AuthModule {}
