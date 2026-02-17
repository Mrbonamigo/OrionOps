import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { prisma } from '@orionops/db';
import { REQUIRE_ROLE_KEY } from './require-role.decorator';
import { roleRank, WorkspaceRole } from './roles';

@Injectable()
export class WorkspaceAccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { userId: string } | undefined;
    if (!user?.userId) throw new ForbiddenException('Not authenticated');

    const workspaceId = req.params?.workspaceId;
    if (!workspaceId) throw new ForbiddenException('Missing workspaceId');

    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: user.userId } },
      select: { role: true, workspaceId: true, userId: true },
    });

    if (!membership) throw new ForbiddenException('No workspace access');

    const required = this.reflector.getAllAndOverride<WorkspaceRole>(
      REQUIRE_ROLE_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );

    if (required) {
      const ok =
        roleRank[membership.role as WorkspaceRole] >= roleRank[required];
      if (!ok) throw new ForbiddenException('Insufficient role');
    }

    // attach for controllers/services to reuse
    req.workspaceMembership = membership;

    return true;
  }
}
