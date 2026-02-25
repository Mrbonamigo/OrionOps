import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { WorkspaceRole as WorkspaceRoleType } from './roles';

type ReqWithWorkspace = Request & {
  workspace?: { id: string; role: WorkspaceRoleType };
};

/**
 * Extracts the current user's workspace role injected by WorkspaceAccessGuard / WorkspaceContextGuard.
 *
 * Usage:
 *   import { WorkspaceRole as WorkspaceRoleParam } from '../auth/rbac/workspace-role.decorator';
 *   ...
 *   @WorkspaceRoleParam() actorRole: WorkspaceRole
 */
export const WorkspaceRole = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): WorkspaceRoleType => {
    const req = ctx.switchToHttp().getRequest<ReqWithWorkspace>();
    return req.workspace!.role;
  },
);
