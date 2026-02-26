import { Controller, Get, Param, Query } from '@nestjs/common';
import { AuditService } from './audit.service';

function parseTake(value: unknown, fallback = 20) {
  const n = typeof value === 'string' ? Number(value) : fallback;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(100, Math.floor(n)));
}

function parseCursor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  return v ? v : null;
}

function parseString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  return v ? v : null;
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (!v) return null;

  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * AuditController exposes workspace-scoped AuditEvent listing with cursor pagination.
 *
 * Route:
 * GET /workspaces/:workspaceId/audit
 *
 * Query params:
 * - take: number (1..100)
 * - cursor: string (AuditEvent.id)
 * - action: string
 * - entityType: string
 * - entityId: string
 * - actorUserId: string
 * - projectId: string (filters via metadata.projectId)
 * - from: ISO date/time (inclusive)
 * - to: ISO date/time (inclusive)
 *
 * Response:
 * { ok, data: { events }, page }
 */
@Controller('workspaces/:workspaceId/audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  async list(
    @Param('workspaceId') workspaceId: string,
    @Query() query: Record<string, unknown>,
  ) {
    const take = parseTake(query.take, 20);
    const cursor = parseCursor(query.cursor);

    const action = parseString(query.action);
    const entityType = parseString(query.entityType);
    const entityId = parseString(query.entityId);
    const actorUserId = parseString(query.actorUserId);
    const projectId = parseString(query.projectId);

    const from = parseDate(query.from);
    const to = parseDate(query.to);

    const result = await this.auditService.list({
      workspaceId,
      take,
      cursor,
      action,
      entityType,
      entityId,
      actorUserId,
      projectId,
      from,
      to,
    });

    return {
      ok: true,
      data: { events: result.events },
      page: result.page,
    };
  }
}
