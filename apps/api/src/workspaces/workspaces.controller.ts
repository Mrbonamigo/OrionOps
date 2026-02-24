// apps/api/src/workspaces/workspaces.controller.ts
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { CurrentUser } from '../common/decorators/current-user';
import { WorkspacesService } from './workspaces.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';

type AuthUser = { id: string; email: string; name: string | null };

@Controller('workspaces')
@UseGuards(BetterAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspaces: WorkspacesService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    return this.workspaces.list(user.id);
  }

  @Post()
  async create(
    @Body() body: CreateWorkspaceDto,
    @CurrentUser() user: AuthUser,
  ) {
    const out = await this.workspaces.create({
      actorUserId: user.id,
      name: body.name,
    });

    return { ok: true, workspace: out };
  }

  @Get(':workspaceId')
  async get(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const out = await this.workspaces.get({
      workspaceId,
      actorUserId: user.id,
    });

    return { ok: true, workspace: out };
  }
}
