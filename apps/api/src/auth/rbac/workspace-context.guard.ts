import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { prisma } from '@orionops/db';

import type { WorkspaceRole } from './roles';

type ApiKeyAuth = {
  type: 'api-key';
  workspaceId: string;
  scopes: string[];
  apiKeyId: string;
};

type ReqWithWorkspace = Request & {
  user?: { id: string; email: string; name: string | null };
  auth?: ApiKeyAuth;
  workspace?: { id: string; role: WorkspaceRole };
};

function getParamAsString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value;
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
    return value[0];
  }
  return null;
}

@Injectable()
export class WorkspaceContextGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ReqWithWorkspace>();

    const workspaceId = getParamAsString((req.params as any)?.workspaceId);
    if (!workspaceId) {
      throw new ForbiddenException('workspaceId param is required');
    }

    // ✅ API key path: workspace is implied by the key
    if (req.auth?.type === 'api-key') {
      if (req.auth.workspaceId !== workspaceId) {
        throw new ForbiddenException(
          'API key is not allowed for this workspace',
        );
      }

      // For API keys, "role" is not meaningful; we set VIEWER so code expecting workspace.role won’t crash.
      // Authorization for API keys is enforced by ScopeGuard.
      req.workspace = { id: workspaceId, role: 'VIEWER' as WorkspaceRole };
      return true;
    }

    // ✅ Session path: validate membership and inject role
    const userId = req.user?.id;
    if (!userId) {
      throw new ForbiddenException('Unauthenticated');
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
      select: { role: true },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace');
    }

    req.workspace = {
      id: workspaceId,
      role: membership.role as WorkspaceRole,
    };

    return true;
  }
}
