import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { REQUIRED_SCOPES_KEY } from './require-scope.decorator';

type ApiKeyAuth = {
  type: 'api-key';
  workspaceId: string;
  scopes: string[];
  apiKeyId: string;
};

type ReqWithAuth = Request & {
  auth?: ApiKeyAuth;
};

@Injectable()
export class ScopeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required =
      this.reflector.getAllAndOverride<string[]>(REQUIRED_SCOPES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    // No scopes required? Allow.
    if (required.length === 0) return true;

    const req = context.switchToHttp().getRequest<ReqWithAuth>();

    // If it's not API key auth, scopes don't apply here (session should be protected by role guards).
    if (!req.auth || req.auth.type !== 'api-key') {
      return true;
    }

    const have = new Set(req.auth.scopes ?? []);
    const missing = required.filter((s) => !have.has(s));

    if (missing.length > 0) {
      throw new ForbiddenException(`Missing scopes: ${missing.join(', ')}`);
    }

    return true;
  }
}
