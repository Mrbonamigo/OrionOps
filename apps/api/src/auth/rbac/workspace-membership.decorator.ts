import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { WorkspaceRole } from './roles';

export type WorkspaceMembership = {
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
};

export const WorkspaceMembership = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): WorkspaceMembership => {
    const req = ctx.switchToHttp().getRequest();
    return req.workspaceMembership;
  },
);
