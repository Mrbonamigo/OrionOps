import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { REQUIRE_ROLE_KEY } from './require-role.decorator';
import { roleRank, type WorkspaceRole } from './roles';

type ApiKeyAuth = {
  type: 'api-key';
  workspaceId: string;
  scopes: string[];
  apiKeyId: string;
};

type ReqWithCtx = Request & {
  auth?: ApiKeyAuth;
  workspace?: { id: string; role: WorkspaceRole };
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required =
      this.reflector.getAllAndOverride<WorkspaceRole>(REQUIRE_ROLE_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? null;

    // No @RequireRole => allow.
    if (!required) return true;

    const req = context.switchToHttp().getRequest<ReqWithCtx>();

    // API keys do not have roles; scopes must protect these endpoints instead.
    if (req.auth?.type === 'api-key') {
      return true;
    }

    const role = req.workspace?.role;
    if (!role) {
      throw new ForbiddenException('Missing workspace context (role)');
    }

    if ((roleRank[role] ?? 0) < (roleRank[required] ?? 0)) {
      throw new ForbiddenException('Insufficient role');
    }

    return true;
  }
}
