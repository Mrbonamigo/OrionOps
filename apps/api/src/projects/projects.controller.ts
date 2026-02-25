import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';

import { ApiKeyGuard } from '../auth/guards/api-key.guard';
import { ApiOrSessionGuard } from '../auth/guards/api-or-session.guard';
import { WorkspaceContextGuard } from '../auth/rbac/workspace-context.guard';
import { ScopeGuard } from '../auth/rbac/scope.guard';
import { RequireScope } from '../auth/rbac/require-scope.decorator';

import { CurrentUser } from '../common/decorators/current-user';
import type { AuthUser } from '../auth/types/auth-user';

import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';

@Controller('workspaces/:workspaceId/projects')
@UseGuards(ApiKeyGuard, ApiOrSessionGuard, WorkspaceContextGuard, ScopeGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @RequireScope('projects:read')
  async list(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthUser | null,
  ) {
    if (!user)
      throw new UnauthorizedException(
        'Session required for this endpoint (for now)',
      );
    return this.projects.list(workspaceId, user.id);
  }

  @Post()
  @RequireScope('projects:write')
  async create(
    @Param('workspaceId') workspaceId: string,
    @Body() body: CreateProjectDto,
    @CurrentUser() user: AuthUser | null,
  ) {
    if (!user)
      throw new UnauthorizedException(
        'Session required for this endpoint (for now)',
      );

    const out = await this.projects.create({
      workspaceId,
      actorUserId: user.id,
      name: body.name,
    });

    return { ok: true, project: out };
  }

  @Get(':projectId')
  @RequireScope('projects:read')
  async get(
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser | null,
  ) {
    if (!user)
      throw new UnauthorizedException(
        'Session required for this endpoint (for now)',
      );

    const out = await this.projects.get({
      projectId,
      workspaceId,
      actorUserId: user.id,
    });

    return { ok: true, project: out };
  }
}
