import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { Throttle, seconds } from '@nestjs/throttler';
import type { Request } from 'express';

import { BetterAuthGuard } from '../auth/guards/better-auth-guard';
import { WorkspaceAccessGuard } from '../auth/rbac/workspace-access.guard';
import type { WorkspaceRole } from '../auth/rbac/roles';
import { CurrentUser } from '../common/decorators/current-user';
import type { AuthUser } from '../auth/types/auth-user';

import { ApiKeysService } from './api-keys.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';

type ReqWithWorkspace = Request & {
  workspace?: { id: string; role: WorkspaceRole };
};

@Controller('w/:workspaceId/api-keys')
@UseGuards(BetterAuthGuard, WorkspaceAccessGuard)
export class ApiKeysController {
  constructor(private readonly apiKeys: ApiKeysService) {}

  @Post()
  @Throttle({ default: { ttl: seconds(60), limit: 10 } })
  async create(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: CreateApiKeyDto,
    @CurrentUser() user: AuthUser,
    @Req() req: ReqWithWorkspace,
  ) {
    this.assertCanManage(req.workspace?.role);

    // (extra safety) o guard já validou, mas manter coerente
    if (req.workspace?.id !== workspaceId) {
      throw new ForbiddenException('Workspace mismatch');
    }

    const result = await this.apiKeys.create({
      workspaceId,
      createdById: user.id,
      name: dto.name,
      scopes: dto.scopes ?? [],
    });

    return result;
  }

  @Get()
  @Throttle({ default: { ttl: seconds(60), limit: 60 } })
  async list(
    @Param('workspaceId') workspaceId: string,
    @Req() req: ReqWithWorkspace,
  ) {
    this.assertCanManage(req.workspace?.role);

    if (req.workspace?.id !== workspaceId) {
      throw new ForbiddenException('Workspace mismatch');
    }

    return this.apiKeys.list(workspaceId);
  }

  @Delete(':apiKeyId')
  @Throttle({ default: { ttl: seconds(60), limit: 20 } })
  async revoke(
    @Param('workspaceId') workspaceId: string,
    @Param('apiKeyId') apiKeyId: string,
    @Req() req: ReqWithWorkspace,
  ) {
    this.assertCanManage(req.workspace?.role);

    if (req.workspace?.id !== workspaceId) {
      throw new ForbiddenException('Workspace mismatch');
    }

    return this.apiKeys.revoke(workspaceId, apiKeyId);
  }

  private assertCanManage(role: WorkspaceRole | undefined) {
    // ajuste se seus roles forem diferentes, mas pelo padrão:
    // OWNER/ADMIN podem gerenciar chaves; MEMBER não.
    const allowed = new Set<WorkspaceRole>(['OWNER', 'ADMIN'] as any);
    if (!role || !allowed.has(role)) {
      throw new ForbiddenException('Insufficient role to manage API keys');
    }
  }
}
