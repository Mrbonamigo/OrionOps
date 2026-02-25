import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import type { WorkspaceRole as WorkspaceRoleType } from './roles';

export const WorkspaceRole = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): WorkspaceRoleType => {
    const req = ctx
      .switchToHttp()
      .getRequest<Request & { workspace?: { role: WorkspaceRoleType } }>();

    return req.workspace!.role;
  },
);
