// apps/api/src/projects/projects.controller.ts
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { CurrentUser } from '../common/decorators/current-user';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';

type AuthUser = { id: string; email: string; name: string | null };

@Controller('workspaces/:workspaceId/projects')
@UseGuards(BetterAuthGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  async list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.projects.list(workspaceId, user.id);
  }

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @Body() body: CreateProjectDto,
    @CurrentUser() user: AuthUser,
  ) {
    const out = await this.projects.create({
      workspaceId,
      actorUserId: user.id,
      name: body.name,
    });

    return { ok: true, project: out };
  }

  @Get(':projectId')
  async get(
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const out = await this.projects.get({
      projectId,
      workspaceId,
      actorUserId: user.id,
    });

    return { ok: true, project: out };
  }
}
