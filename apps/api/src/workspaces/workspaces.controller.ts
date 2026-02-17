import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { prisma } from '@orionops/db';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user';
import type { AuthUser } from '../common/decorators/current-user';

import { WorkspaceAccessGuard } from '../auth/rbac/workspace-access.guard';
import { RequireRole } from '../auth/rbac/require-role.decorator';

@Controller('/workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: user.userId },
      include: { workspace: true },
      orderBy: { createdAt: 'desc' },
    });

    return memberships.map((m) => ({
      workspace: m.workspace,
      role: m.role,
    }));
  }

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() body: { name: string }) {
    const name = body?.name?.trim();
    if (!name) return { ok: false, error: 'Missing name' };

    const workspace = await prisma.workspace.create({
      data: {
        name,
        members: { create: { userId: user.userId, role: 'OWNER' } },
      },
    });

    return { ok: true, workspace };
  }

  @Get('/:workspaceId')
  @UseGuards(WorkspaceAccessGuard)
  @RequireRole('VIEWER')
  async getOne(@Param('workspaceId') workspaceId: string) {
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
    });
    return { ok: true, workspace };
  }
}
