import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { z } from 'zod';

import { ApiKeyGuard } from '../auth/guards/api-key.guard';
import { ApiOrSessionGuard } from '../auth/guards/api-or-session.guard';
import { WorkspaceContextGuard } from '../auth/rbac/workspace-context.guard';
import { ScopeGuard } from '../auth/rbac/scope.guard';
import { RequireScope } from '../auth/rbac/require-scope.decorator';

import { CurrentUser } from '../common/decorators/current-user';
import type { AuthUser } from '../auth/types/auth-user';

import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';

const ListProjectsQuerySchema = z.object({
  // Cursor-based pagination (by id)
  cursor: z.string().min(1).optional(),
  take: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined ? undefined : Number(v)))
    .refine(
      (v) => v === undefined || Number.isFinite(v),
      'take must be a number',
    )
    .transform((v) => {
      if (v === undefined) return 20;
      const n = Math.trunc(v);
      if (n < 1) return 1;
      if (n > 50) return 50;
      return n;
    }),
  direction: z.enum(['forward', 'backward']).optional().default('forward'),

  // Filters
  q: z.string().trim().min(1).max(100).optional(),

  // Sorting (cursor is only supported when sortBy=id)
  sortBy: z.enum(['id', 'createdAt', 'name']).optional().default('id'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});

const CreateProjectBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional(),
});

@Controller('workspaces/:workspaceId/projects')
@UseGuards(ApiKeyGuard, ApiOrSessionGuard, WorkspaceContextGuard, ScopeGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @RequireScope('projects:read')
  async list(
    @Param('workspaceId') workspaceId: string,
    @Query() query: unknown,
    @CurrentUser() user: AuthUser | null,
  ) {
    if (!user) {
      throw new UnauthorizedException(
        'Session required for this endpoint (for now)',
      );
    }

    const parsed = ListProjectsQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Invalid query parameters',
        issues: parsed.error.issues,
      });
    }

    const { cursor, take, direction, q, sortBy, order } = parsed.data;

    // Cursor pagination is only consistent when ordering by a unique field.
    // We use "id" as the cursor field in this first Core Data iteration.
    if (cursor && sortBy !== 'id') {
      throw new BadRequestException({
        message: 'Cursor pagination is only supported when sortBy=id (for now)',
      });
    }

    const out = await this.projects.list({
      workspaceId,
      userId: user.id,
      cursor,
      take,
      direction,
      q,
      sortBy,
      order,
    });

    return {
      ok: true,
      projects: out.items,
      page: {
        nextCursor: out.nextCursor,
        take,
        direction,
        sortBy,
        order,
      },
    };
  }

  @Post()
  @RequireScope('projects:write')
  async create(
    @Param('workspaceId') workspaceId: string,
    @Body() body: CreateProjectDto,
    @CurrentUser() user: AuthUser | null,
  ) {
    if (!user) {
      throw new UnauthorizedException(
        'Session required for this endpoint (for now)',
      );
    }

    const parsed = CreateProjectBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Invalid request body',
        issues: parsed.error.issues,
      });
    }

    const out = await this.projects.create({
      workspaceId,
      actorUserId: user.id,
      name: parsed.data.name,
      description: parsed.data.description,
    });

    return { ok: true, project: out };
  }

  @Get(':projectId')
  @RequireScope('projects:read')
  async get(
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser | null,
  ) {
    if (!user) {
      throw new UnauthorizedException(
        'Session required for this endpoint (for now)',
      );
    }

    const out = await this.projects.get({
      projectId,
      workspaceId,
      actorUserId: user.id,
    });

    return { ok: true, project: out };
  }
}
