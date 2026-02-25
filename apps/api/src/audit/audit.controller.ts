import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';

import { AuditService } from './audit.service';

import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { WorkspaceAccessGuard } from '../auth/rbac/workspace-access.guard';
import { RequireRole } from '../auth/rbac/require-role.decorator';

import { ApiKeyGuard } from '../auth/guards/api-key.guard';
import { ApiOrSessionGuard } from '../auth/guards/api-or-session.guard';
import { WorkspaceContextGuard } from '../auth/rbac/workspace-context.guard';
import { ScopeGuard } from '../auth/rbac/scope.guard';
import { RequireScope } from '../auth/rbac/require-scope.decorator';

/**
 * We expose the same endpoint for both:
 * - Session users (ADMIN required)
 * - API keys (audit:read scope required)
 *
 * Guards:
 * - ApiKeyGuard (optional): reads x-api-key, injects req.auth
 * - ApiOrSessionGuard: API key OR cookie session
 * - WorkspaceContextGuard: validates workspace for both auth types
 * - ScopeGuard: applies scopes only for API keys
 *
 * Role enforcement:
 * - @RequireRole('ADMIN') still protects session users
 * - API keys bypass role checks; scopes protect them instead
 */
@Controller('workspaces/:workspaceId/audit')
@UseGuards(ApiKeyGuard, ApiOrSessionGuard, WorkspaceContextGuard, ScopeGuard)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequireRole('ADMIN')
  @RequireScope('audit:read')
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
