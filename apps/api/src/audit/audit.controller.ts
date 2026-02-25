import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { WorkspaceAccessGuard } from '../auth/rbac/workspace-access.guard';
import { RequireRole } from '../auth/rbac/require-role.decorator';

@Controller('workspaces/:workspaceId/audit')
@UseGuards(BetterAuthGuard, WorkspaceAccessGuard)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequireRole('ADMIN')
  async list(
    @Param('workspaceId') workspaceId: string,
    @Query('limit') limit?: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.audit.list({
      workspaceId,
      limit: limit ? Number(limit) : 50,
      cursor: cursor ?? null,
    });
  }
}
