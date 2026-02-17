import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { prisma } from '@orionops/db';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../auth/rbac/workspace-access.guard';
import { RequireRole } from '../auth/rbac/require-role.decorator';

@Controller('workspaces/:workspaceId/projects')
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class ProjectsController {
  @Get()
  @RequireRole('VIEWER')
  async list(@Param('workspaceId') workspaceId: string) {
    const projects = await prisma.project.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });
    return { ok: true, projects };
  }

  @Post()
  @RequireRole('MEMBER')
  async create(
    @Param('workspaceId') workspaceId: string,
    @Body() body: { name: string; description?: string },
  ) {
    const name = body?.name?.trim();
    if (!name) return { ok: false, error: 'Missing name' };

    const project = await prisma.project.create({
      data: {
        workspaceId,
        name,
        description: body.description?.trim() || null,
      },
    });

    return { ok: true, project };
  }
}
