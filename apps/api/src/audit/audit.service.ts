import { Injectable } from '@nestjs/common';
import { PrismaService } from '../db/prisma.service';

export type AuditListInput = {
  workspaceId: string;
  take: number;
  cursor: string | null;

  action: string | null;
  entityType: string | null;
  entityId: string | null;
  actorUserId: string | null;

  projectId: string | null;

  from: Date | null; // inclusive
  to: Date | null; // inclusive
};

function clampTake(n: number) {
  return Math.max(1, Math.min(100, Math.floor(n)));
}

/**
 * AuditService provides list/search functionality for AuditEvent.
 * Cursor pagination is based on the unique "id" field.
 *
 * Ordering:
 * - createdAt desc
 * - id desc (tie-breaker)
 *
 * Filters:
 * - action, entityType, entityId, actorUserId
 * - createdAt range (from/to)
 * - projectId via metadata.projectId (JSON path filter)
 */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async list(input: AuditListInput) {
    const take = clampTake(input.take);

    const where: any = {
      workspaceId: input.workspaceId,
    };

    if (input.action) where.action = input.action;
    if (input.entityType) where.entityType = input.entityType;
    if (input.entityId) where.entityId = input.entityId;
    if (input.actorUserId) where.actorUserId = input.actorUserId;

    if (input.projectId) {
      // Prisma JSON filter: metadata.path(["projectId"]) equals "<id>"
      // Assumes metadata is stored as object and includes projectId.
      where.metadata = { path: ['projectId'], equals: input.projectId };
    }

    if (input.from || input.to) {
      where.createdAt = {};
      if (input.from) where.createdAt.gte = input.from;
      if (input.to) where.createdAt.lte = input.to;
    }

    // Fetch one extra item to detect nextCursor.
    const rows = input.cursor
      ? await this.prisma.client.auditEvent.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: take + 1,
          cursor: { id: input.cursor },
          skip: 1,
        })
      : await this.prisma.client.auditEvent.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: take + 1,
        });

    const hasMore = rows.length > take;
    const events = hasMore ? rows.slice(0, take) : rows;
    const nextCursor = hasMore ? (events[events.length - 1]?.id ?? null) : null;

    return {
      events,
      page: {
        nextCursor,
        take,
        direction: 'forward' as const,
        sortBy: 'createdAt' as const,
        order: 'desc' as const,
      },
    };
  }
}
