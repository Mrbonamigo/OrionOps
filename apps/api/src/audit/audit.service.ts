import { Injectable } from '@nestjs/common';
import { prisma } from '@orionops/db';
import { getRequestContext } from '../common/request-context/storage';
import { RealtimeGateway } from '../realtime/realtime.gateway';

export type AuditRecordInput = {
  workspaceId: string;
  actorUserId?: string | null;

  action: string;
  entityType?: string | null;
  entityId?: string | null;

  before?: unknown;
  after?: unknown;
  metadata?: unknown;

  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
};

@Injectable()
export class AuditService {
  constructor(private readonly realtime: RealtimeGateway) {}

  async record(input: AuditRecordInput) {
    const ctx = getRequestContext();

    const ip = input.ip ?? ctx?.ip ?? null;
    const userAgent = input.userAgent ?? ctx?.userAgent ?? null;
    const requestId = input.requestId ?? ctx?.requestId ?? null;

    const created = await prisma.auditEvent.create({
      data: {
        workspaceId: input.workspaceId,
        actorUserId: input.actorUserId ?? null,

        action: input.action,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,

        before: (input.before as any) ?? null,
        after: (input.after as any) ?? null,
        metadata: (input.metadata as any) ?? null,

        ip,
        userAgent,
        requestId,
      },
    });

    // Realtime mirror: broadcast to workspace room
    this.realtime.emitAuditEvent(input.workspaceId, created);

    return created;
  }
}
