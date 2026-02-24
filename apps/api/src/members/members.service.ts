import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import crypto from 'crypto';
import { prisma } from '@orionops/db';

import type { WorkspaceRole as Role } from '../auth/rbac/roles';
import { AuditService } from '../audit/audit.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

type MemberListItem = {
  user: { id: string; email: string; name: string | null };
  role: Role;
  createdAt: Date;
};

type InviteItem = {
  id: string;
  email: string;
  role: Role;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  createdByUserId: string;
  acceptedByUserId: string | null;
  revokedByUserId: string | null;
};

type CreateInviteResult = {
  ok: true;
  invite: InviteItem;
  token?: string;
};

type ResendInviteResult = {
  ok: true;
  invite: InviteItem;
  token?: string;
};

type AcceptInviteResult = {
  ok: true;
  workspaceId: string;
  role: Role;
};

const roleRank: Record<Role, number> = {
  OWNER: 4,
  ADMIN: 3,
  MEMBER: 2,
  VIEWER: 1,
};

function sha256(input: string) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function normalizeEmail(email: string) {
  return email.toLowerCase().trim();
}

function canAssignRole(actorRole: Role, targetRole: Role) {
  // Only OWNER can assign OWNER.
  if (targetRole === 'OWNER') return actorRole === 'OWNER';

  // From here, targetRole is guaranteed to be NOT 'OWNER' (TypeScript knows it).
  if (actorRole === 'OWNER') return true;
  if (actorRole === 'ADMIN') return true;

  return false;
}

function shouldReturnInviteToken() {
  // NEVER in production. In dev you can enable explicitly.
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.INVITES_RETURN_TOKEN === 'true'
  );
}

@Injectable()
export class MembersService {
  constructor(
    private readonly audit: AuditService,
    @Optional() private readonly realtime?: RealtimeGateway,
  ) {}

  private async auditSafe(input: {
    workspaceId: string;
    actorUserId?: string | null;
    action: string;
    entityType?: string | null;
    entityId?: string | null;
    before?: unknown;
    after?: unknown;
    metadata?: unknown;
  }) {
    try {
      // AuditService should enrich ip/userAgent/requestId from request context if available
      await this.audit.record({
        workspaceId: input.workspaceId,
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        before: input.before ?? null,
        after: input.after ?? null,
        metadata: input.metadata ?? null,
      });

      // Optional realtime fanout
      this.realtime?.emitAuditEvent(input.workspaceId, {
        action: input.action,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        before: input.before ?? null,
        after: input.after ?? null,
        metadata: input.metadata ?? null,
        createdAt: new Date().toISOString(),
      });
    } catch {
      // Never block main flow because of auditing
    }
  }

  private async getActorRole(
    workspaceId: string,
    actorUserId: string,
  ): Promise<Role> {
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId: actorUserId },
      },
      select: { role: true },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace');
    }

    return membership.role as Role;
  }

  async listMembers(workspaceId: string): Promise<MemberListItem[]> {
    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: { user: { select: { id: true, email: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    });

    return members.map((m) => ({
      user: m.user,
      role: m.role as Role,
      createdAt: m.createdAt,
    }));
  }

  async listInvites(workspaceId: string): Promise<InviteItem[]> {
    const invites = await prisma.workspaceInvite.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
        revokedAt: true,
        createdAt: true,
        createdByUserId: true,
        acceptedByUserId: true,
        revokedByUserId: true,
      },
    });

    return invites.map((i) => ({
      id: i.id,
      email: i.email,
      role: i.role as Role,
      expiresAt: i.expiresAt,
      acceptedAt: i.acceptedAt,
      revokedAt: i.revokedAt,
      createdAt: i.createdAt,
      createdByUserId: i.createdByUserId,
      acceptedByUserId: i.acceptedByUserId,
      revokedByUserId: i.revokedByUserId,
    }));
  }

  async createInvite(params: {
    workspaceId: string;
    actorUserId: string;
    email: string;
    role: Role;
    expiresInDays: number;
  }): Promise<CreateInviteResult> {
    const email = normalizeEmail(params.email);
    const expiresInDays = Math.max(
      1,
      Math.min(30, Number(params.expiresInDays ?? 7) || 7),
    );

    const actorRole = await this.getActorRole(
      params.workspaceId,
      params.actorUserId,
    );

    if (!canAssignRole(actorRole, params.role)) {
      throw new ForbiddenException('You cannot invite with this role');
    }

    const tokenRaw = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(tokenRaw);
    const expiresAt = new Date(
      Date.now() + expiresInDays * 24 * 60 * 60 * 1000,
    );

    const invite = await prisma.workspaceInvite.create({
      data: {
        workspaceId: params.workspaceId,
        email,
        role: params.role,
        tokenHash,
        expiresAt,
        createdByUserId: params.actorUserId,
      },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
        revokedAt: true,
        createdAt: true,
        createdByUserId: true,
        acceptedByUserId: true,
        revokedByUserId: true,
      },
    });

    await this.auditSafe({
      workspaceId: params.workspaceId,
      actorUserId: params.actorUserId,
      action: 'INVITE_CREATED',
      entityType: 'WorkspaceInvite',
      entityId: invite.id,
      before: null,
      after: {
        id: invite.id,
        role: invite.role,
        email: invite.email,
        createdAt: invite.createdAt,
        expiresAt: invite.expiresAt,
      },
      metadata: {
        role: invite.role,
        email: invite.email,
        actorRole,
        expiresInDays,
      },
    });

    const out: CreateInviteResult = {
      ok: true,
      invite: {
        id: invite.id,
        email: invite.email,
        role: invite.role as Role,
        expiresAt: invite.expiresAt,
        acceptedAt: invite.acceptedAt,
        revokedAt: invite.revokedAt,
        createdAt: invite.createdAt,
        createdByUserId: invite.createdByUserId,
        acceptedByUserId: invite.acceptedByUserId,
        revokedByUserId: invite.revokedByUserId,
      },
    };

    if (shouldReturnInviteToken()) out.token = tokenRaw;
    return out;
  }

  async resendInvite(params: {
    workspaceId: string;
    actorUserId: string;
    inviteId: string;
  }): Promise<ResendInviteResult> {
    const actorRole = await this.getActorRole(
      params.workspaceId,
      params.actorUserId,
    );

    const invite = await prisma.workspaceInvite.findUnique({
      where: { id: params.inviteId },
      select: {
        id: true,
        workspaceId: true,
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
        revokedAt: true,
        createdAt: true,
        createdByUserId: true,
        acceptedByUserId: true,
        revokedByUserId: true,
      },
    });

    if (!invite || invite.workspaceId !== params.workspaceId) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.revokedAt) throw new BadRequestException('Invite is revoked');
    if (invite.acceptedAt)
      throw new BadRequestException('Invite already accepted');

    // Re-enforce role assignment permission (e.g. ADMIN cannot resend OWNER invites)
    if (!canAssignRole(actorRole, invite.role as Role)) {
      throw new ForbiddenException('You cannot resend an invite for this role');
    }

    const tokenRaw = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(tokenRaw);

    const updated = await prisma.workspaceInvite.update({
      where: { id: invite.id },
      data: {
        tokenHash,
      },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
        revokedAt: true,
        createdAt: true,
        createdByUserId: true,
        acceptedByUserId: true,
        revokedByUserId: true,
      },
    });

    await this.auditSafe({
      workspaceId: params.workspaceId,
      actorUserId: params.actorUserId,
      action: 'INVITE_RESENT',
      entityType: 'WorkspaceInvite',
      entityId: updated.id,
      before: { id: invite.id, email: invite.email, role: invite.role },
      after: { id: updated.id, email: updated.email, role: updated.role },
      metadata: { actorRole },
    });

    const out: ResendInviteResult = {
      ok: true,
      invite: {
        id: updated.id,
        email: updated.email,
        role: updated.role as Role,
        expiresAt: updated.expiresAt,
        acceptedAt: updated.acceptedAt,
        revokedAt: updated.revokedAt,
        createdAt: updated.createdAt,
        createdByUserId: updated.createdByUserId,
        acceptedByUserId: updated.acceptedByUserId,
        revokedByUserId: updated.revokedByUserId,
      },
    };

    if (shouldReturnInviteToken()) out.token = tokenRaw;
    return out;
  }

  async revokeInvite(params: {
    workspaceId: string;
    actorUserId: string;
    inviteId: string;
  }): Promise<{ ok: true }> {
    await this.getActorRole(params.workspaceId, params.actorUserId);

    const invite = await prisma.workspaceInvite.findUnique({
      where: { id: params.inviteId },
      select: {
        id: true,
        workspaceId: true,
        revokedAt: true,
        acceptedAt: true,
        email: true,
        role: true,
      },
    });

    if (!invite || invite.workspaceId !== params.workspaceId) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.acceptedAt)
      throw new BadRequestException('Invite already accepted');
    if (invite.revokedAt) return { ok: true };

    const updated = await prisma.workspaceInvite.update({
      where: { id: invite.id },
      data: { revokedAt: new Date(), revokedByUserId: params.actorUserId },
      select: { id: true, revokedAt: true, revokedByUserId: true },
    });

    await this.auditSafe({
      workspaceId: params.workspaceId,
      actorUserId: params.actorUserId,
      action: 'INVITE_REVOKED',
      entityType: 'WorkspaceInvite',
      entityId: invite.id,
      before: { revokedAt: null },
      after: {
        revokedAt: updated.revokedAt,
        revokedByUserId: updated.revokedByUserId,
      },
      metadata: { email: invite.email, role: invite.role },
    });

    return { ok: true };
  }

  async acceptInvite(params: {
    actorUserId: string;
    tokenRaw: string;
  }): Promise<AcceptInviteResult> {
    const tokenRaw = params.tokenRaw?.trim();
    if (!tokenRaw) throw new BadRequestException('Token is required');

    const tokenHash = sha256(tokenRaw);

    const invite = await prisma.workspaceInvite.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        workspaceId: true,
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
        revokedAt: true,
      },
    });

    if (!invite) throw new NotFoundException('Invite not found');
    if (invite.revokedAt) throw new BadRequestException('Invite is revoked');
    if (invite.acceptedAt)
      throw new BadRequestException('Invite already accepted');
    if (invite.expiresAt.getTime() < Date.now())
      throw new BadRequestException('Invite expired');

    const user = await prisma.user.findUnique({
      where: { id: params.actorUserId },
      select: { id: true, email: true },
    });

    if (!user) throw new NotFoundException('User not found');

    // Prevent token sharing: invite email must match the logged-in user's email
    if (normalizeEmail(user.email) !== normalizeEmail(invite.email)) {
      throw new ForbiddenException('This invite is not for your email');
    }

    const now = new Date();

    await prisma.$transaction([
      prisma.workspaceMember.upsert({
        where: {
          workspaceId_userId: {
            workspaceId: invite.workspaceId,
            userId: params.actorUserId,
          },
        },
        create: {
          workspaceId: invite.workspaceId,
          userId: params.actorUserId,
          role: invite.role as Role,
        },
        update: {
          role: invite.role as Role,
        },
      }),
      prisma.workspaceInvite.update({
        where: { id: invite.id },
        data: { acceptedAt: now, acceptedByUserId: params.actorUserId },
      }),
    ]);

    await this.auditSafe({
      workspaceId: invite.workspaceId,
      actorUserId: params.actorUserId,
      action: 'INVITE_ACCEPTED',
      entityType: 'WorkspaceInvite',
      entityId: invite.id,
      before: null,
      after: {
        id: invite.id,
        email: invite.email,
        role: invite.role,
        acceptedAt: now,
      },
      metadata: { role: invite.role, email: invite.email },
    });

    return {
      ok: true,
      workspaceId: invite.workspaceId,
      role: invite.role as Role,
    };
  }

  async removeMember(params: {
    workspaceId: string;
    actorUserId: string;
    targetUserId: string;
  }): Promise<{ ok: true }> {
    const actorRole = await this.getActorRole(
      params.workspaceId,
      params.actorUserId,
    );

    const target = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: params.workspaceId,
          userId: params.targetUserId,
        },
      },
      select: { role: true, userId: true },
    });

    if (!target) throw new NotFoundException('Member not found');

    const targetRole = target.role as Role;

    // Only OWNER can remove another OWNER
    if (targetRole === 'OWNER' && actorRole !== 'OWNER') {
      throw new ForbiddenException('Only OWNER can remove an OWNER');
    }

    // Prevent removing the last OWNER
    if (targetRole === 'OWNER') {
      const owners = await prisma.workspaceMember.count({
        where: { workspaceId: params.workspaceId, role: 'OWNER' },
      });
      if (owners <= 1) {
        throw new BadRequestException('Cannot remove the last OWNER');
      }
    }

    // Optional extra rule: lower roles cannot remove higher roles
    if (roleRank[actorRole] < roleRank[targetRole]) {
      throw new ForbiddenException(
        'You cannot remove a member with a higher role',
      );
    }

    await prisma.workspaceMember.delete({
      where: {
        workspaceId_userId: {
          workspaceId: params.workspaceId,
          userId: params.targetUserId,
        },
      },
    });

    await this.auditSafe({
      workspaceId: params.workspaceId,
      actorUserId: params.actorUserId,
      action: 'MEMBER_REMOVED',
      entityType: 'WorkspaceMember',
      entityId: `${params.workspaceId}:${params.targetUserId}`,
      before: { role: target.role },
      after: null,
      metadata: { actorRole, targetUserId: params.targetUserId },
    });

    return { ok: true };
  }

  async updateMemberRole(params: {
    workspaceId: string;
    actorUserId: string;
    actorRole: Role;
    targetUserId: string;
    newRole: Role;
  }): Promise<{ userId: string; workspaceId: string; role: Role }> {
    if (!canAssignRole(params.actorRole, params.newRole)) {
      throw new ForbiddenException('You cannot assign this role');
    }

    const target = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: params.workspaceId,
          userId: params.targetUserId,
        },
      },
      select: { role: true, userId: true },
    });

    if (!target) throw new NotFoundException('Member not found');

    const targetRole = target.role as Role;

    // Only OWNER can modify another OWNER
    if (targetRole === 'OWNER' && params.actorRole !== 'OWNER') {
      throw new ForbiddenException('Only OWNER can modify an OWNER');
    }

    // Prevent demoting the last OWNER
    if (targetRole === 'OWNER' && params.newRole !== 'OWNER') {
      const owners = await prisma.workspaceMember.count({
        where: { workspaceId: params.workspaceId, role: 'OWNER' },
      });
      if (owners <= 1) {
        throw new BadRequestException('Cannot demote the last OWNER');
      }
    }

    const updated = await prisma.workspaceMember.update({
      where: {
        workspaceId_userId: {
          workspaceId: params.workspaceId,
          userId: params.targetUserId,
        },
      },
      data: { role: params.newRole },
      select: { userId: true, workspaceId: true, role: true },
    });

    await this.auditSafe({
      workspaceId: params.workspaceId,
      actorUserId: params.actorUserId,
      action: 'MEMBER_ROLE_CHANGED',
      entityType: 'WorkspaceMember',
      entityId: `${params.workspaceId}:${params.targetUserId}`,
      before: { role: target.role },
      after: { role: updated.role },
      metadata: {
        actorRole: params.actorRole,
        targetUserId: params.targetUserId,
        newRole: params.newRole,
      },
    });

    return {
      userId: updated.userId,
      workspaceId: updated.workspaceId,
      role: updated.role as Role,
    };
  }
}
