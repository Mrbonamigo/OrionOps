import { Controller, Get, UseGuards } from "@nestjs/common";
import { BetterAuthGuard } from "./guards/better-auth-guard";
import { CurrentUser } from "../common/decorators/current-user";
import type { AuthUser } from "./types/auth-user";

@Controller("auth")
export class AuthController {
  @Get("health")
  health() {
    return { ok: true };
  }

  // Useful endpoint to validate session/cookie
  @Get("me")
  @UseGuards(BetterAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return { user };
  }
}