import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { prisma } from '@orionops/db';

import type { WorkspaceRole } from './roles';

type ReqWithWorkspace = Request & {
  user?: { id: string; email: string; name: string | null };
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
export class WorkspaceAccessGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ReqWithWorkspace>();

    const workspaceId = getParamAsString((req.params as any)?.workspaceId);
    const userId = req.user?.id;

    if (!workspaceId) {
      throw new ForbiddenException('workspaceId param is required');
    }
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
