import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { TasksService } from './tasks.service';
import {
  CreateTaskDto,
  TASK_STATUSES,
  type TaskStatus,
} from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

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

function parseQ(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  return v ? v : null;
}

function parseSortBy(value: unknown): 'id' | 'createdAt' | 'dueAt' {
  if (value === 'createdAt') return 'createdAt';
  if (value === 'dueAt') return 'dueAt';
  return 'id';
}

function parseOrder(value: unknown): 'asc' | 'desc' {
  return value === 'asc' ? 'asc' : 'desc';
}

function parseStatus(value: unknown): TaskStatus | null {
  if (typeof value !== 'string') return null;
  return (TASK_STATUSES as readonly string[]).includes(value)
    ? (value as TaskStatus)
    : null;
}

function getRequestId(req: Request): string | null {
  const anyReq = req as any;
  return (
    anyReq.requestId ??
    anyReq.id ??
    (typeof req.headers['x-request-id'] === 'string'
      ? req.headers['x-request-id']
      : null) ??
    null
  );
}

function getActorUserId(req: Request): string | null {
  const anyReq = req as any;

  // Common patterns: req.user.id, req.auth.userId, req.userId
  const id = anyReq?.user?.id ?? anyReq?.auth?.userId ?? anyReq?.userId ?? null;

  return typeof id === 'string' ? id : null;
}

function getIp(req: Request): string | null {
  const ip = (req as any).ip;
  return typeof ip === 'string' ? ip : null;
}

function getUserAgent(req: Request): string | null {
  const ua = req.headers['user-agent'];
  return typeof ua === 'string' ? ua : null;
}

/**
 * TasksController exposes HTTP endpoints for task operations.
 * Response shape is standardized:
 * { ok, data }
 *
 * This controller also forwards audit context (actorUserId, requestId, ip, userAgent)
 * so TasksService can emit AuditEvent records.
 */
@Controller('workspaces/:workspaceId/projects/:projectId/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  async create(
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateTaskDto,
    @Req() req: Request,
  ) {
    const task = await this.tasksService.create(workspaceId, projectId, dto, {
      actorUserId: getActorUserId(req),
      requestId: getRequestId(req),
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return {
      ok: true,
      data: { task },
    };
  }

  @Get()
  async list(
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Query() query: Record<string, unknown>,
  ) {
    const take = parseTake(query.take, 20);
    const cursor = parseCursor(query.cursor);
    const q = parseQ(query.q);
    const status = parseStatus(query.status);
    const sortBy = parseSortBy(query.sortBy);
    const order = parseOrder(query.order);

    const result = await this.tasksService.list({
      workspaceId,
      projectId,
      take,
      cursor,
      q,
      status,
      sortBy,
      order,
    });

    return {
      ok: true,
      data: { tasks: result.tasks },
      page: result.page,
    };
  }

  @Patch(':taskId')
  async update(
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
    @Req() req: Request,
  ) {
    const task = await this.tasksService.update(
      workspaceId,
      projectId,
      taskId,
      dto,
      {
        actorUserId: getActorUserId(req),
        requestId: getRequestId(req),
        ip: getIp(req),
        userAgent: getUserAgent(req),
      },
    );

    return {
      ok: true,
      data: { task },
    };
  }
}
