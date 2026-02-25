import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { RequireRole } from '../auth/rbac/require-role.decorator';
import { WorkspaceAccessGuard } from '../auth/rbac/workspace-access.guard';
import type { WorkspaceRole } from '../auth/rbac/roles';
import { WorkspaceRole as WorkspaceRoleParam } from '../auth/rbac/workspace-role.decorator';
import { CurrentUser } from '../common/decorators/current-user';
import type { AuthUser } from '../auth/types/auth-user';

import { MembersService } from './members.service';
import { CreateInviteDto } from './dto/create-invite.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';

@Controller('workspaces/:workspaceId')
@UseGuards(BetterAuthGuard, WorkspaceAccessGuard)
export class WorkspaceMembersController {
  constructor(private readonly members: MembersService) {}

  @Get('members')
  @RequireRole('VIEWER')
  async listMembers(@Param('workspaceId') workspaceId: string) {
    return this.members.listMembers(workspaceId);
  }

  @Patch('members/:userId')
  @RequireRole('ADMIN')
  async updateRole(
    @Param('workspaceId') workspaceId: string,
    @Param('userId') userId: string,
    @Body() body: UpdateMemberRoleDto,
    @CurrentUser() actor: AuthUser,
    @WorkspaceRoleParam() actorRole: WorkspaceRole,
  ) {
    const out = await this.members.updateMemberRole({
      workspaceId,
      actorUserId: actor.id,
      actorRole,
      targetUserId: userId,
      newRole: body.role as WorkspaceRole,
    });

    return { ok: true, member: out };
  }

  @Delete('members/:userId')
  @RequireRole('ADMIN')
  async removeMember(
    @Param('workspaceId') workspaceId: string,
    @Param('userId') userId: string,
    @CurrentUser() actor: AuthUser,
  ) {
    await this.members.removeMember({
      workspaceId,
      actorUserId: actor.id,
      targetUserId: userId,
    });

    return { ok: true };
  }

  @Get('invites')
  @RequireRole('ADMIN')
  async listInvites(@Param('workspaceId') workspaceId: string) {
    return this.members.listInvites(workspaceId);
  }

  @Post('invites')
  @RequireRole('ADMIN')
  async createInvite(
    @Param('workspaceId') workspaceId: string,
    @Body() body: CreateInviteDto,
    @CurrentUser() actor: AuthUser,
  ) {
    const role = (body.role ?? 'MEMBER') as WorkspaceRole;
    const expiresInDays = body.expiresInDays ?? 7;

    return this.members.createInvite({
      workspaceId,
      actorUserId: actor.id,
      email: body.email,
      role,
      expiresInDays,
    });
  }

  @Post('invites/:inviteId/resend')
  @RequireRole('ADMIN')
  async resendInvite(
    @Param('workspaceId') workspaceId: string,
    @Param('inviteId') inviteId: string,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.members.resendInvite({
      workspaceId,
      actorUserId: actor.id,
      inviteId,
    });
  }

  @Delete('invites/:inviteId')
  @RequireRole('ADMIN')
  async revokeInvite(
    @Param('workspaceId') workspaceId: string,
    @Param('inviteId') inviteId: string,
    @CurrentUser() actor: AuthUser,
  ) {
    await this.members.revokeInvite({
      workspaceId,
      actorUserId: actor.id,
      inviteId,
    });

    return { ok: true };
  }
}
