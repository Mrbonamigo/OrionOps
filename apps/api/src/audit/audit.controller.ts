// apps/api/src/audit/audit.controller.ts
import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { RequireRole } from '../auth/rbac/require-role.decorator';
import { WorkspaceAccessGuard } from '../auth/rbac/workspace-access.guard';
import { AuditService } from './audit.service';

@Controller('workspaces/:workspaceId/audit')
@UseGuards(BetterAuthGuard, WorkspaceAccessGuard)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequireRole('VIEWER')
  async list(
    @Param('workspaceId') workspaceId: string,
    @Query('limit') limitRaw?: string,
    @Query('cursor') cursor?: string,
  ) {
    const limit = Math.max(1, Math.min(100, Number(limitRaw ?? 20) || 20));
    return this.audit.list({ workspaceId, limit, cursor: cursor ?? null });
  }
}
