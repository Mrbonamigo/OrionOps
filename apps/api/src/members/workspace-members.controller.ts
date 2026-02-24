// apps/api/src/members/workspace-members.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { prisma } from '@orionops/db';

import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { RequireRole } from '../auth/rbac/require-role.decorator';
import { WorkspaceAccessGuard } from '../auth/rbac/workspace-access.guard';
import type { WorkspaceRole } from '../auth/rbac/roles';
import { CurrentUser } from '../common/decorators/current-user';

import { MembersService } from './members.service';
import { CreateInviteDto } from './dto/create-invite.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';

type AuthUser = { id: string; email: string; name: string | null };

@Controller('workspaces/:workspaceId')
@UseGuards(BetterAuthGuard, WorkspaceAccessGuard)
export class WorkspaceMembersController {
  constructor(private readonly members: MembersService) {}

  private async getActorRoleOrThrow(
    workspaceId: string,
    actorUserId: string,
  ): Promise<WorkspaceRole> {
    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: actorUserId } },
      select: { role: true },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace');
    }

    return membership.role as WorkspaceRole;
  }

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
  ) {
    const actorRole = await this.getActorRoleOrThrow(workspaceId, actor.id);

    const out = await this.members.updateMemberRole({
      workspaceId,
      actorUserId: actor.id,
      actorRole, // ✅ FIX: required by service contract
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

    const out = await this.members.createInvite({
      workspaceId,
      actorUserId: actor.id,
      email: body.email,
      role,
      expiresInDays,
    });

    return out;
  }

  @Post('invites/:inviteId/resend')
  @RequireRole('ADMIN')
  async resendInvite(
    @Param('workspaceId') workspaceId: string,
    @Param('inviteId') inviteId: string,
    @CurrentUser() actor: AuthUser,
  ) {
    const out = await this.members.resendInvite({
      workspaceId,
      actorUserId: actor.id,
      inviteId,
    });

    return out;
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
