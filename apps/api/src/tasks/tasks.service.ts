import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../db/prisma.service';
import { CreateTaskDto, type TaskStatus } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

type ListTasksInput = {
  workspaceId: string;
  projectId: string;
  take: number;
  cursor: string | null;
  q: string | null;
  status: TaskStatus | null;
  sortBy: 'id' | 'createdAt' | 'dueAt';
  order: 'asc' | 'desc';
};

type AuditContext = {
  actorUserId?: string | null;
  requestId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
};

function computeCompletedAt(existing: Date | null, nextStatus: TaskStatus) {
  // Semantics:
  // - DONE -> set completedAt if missing
  // - Otherwise (TODO/IN_PROGRESS/CANCELED) -> clear completedAt
  if (nextStatus === 'DONE') return existing ?? new Date();
  return null;
}

function toJsonSafe(value: unknown) {
  // Prisma returns Dates and other non-JSON types; JSON stringify/parse normalizes safely.
  return JSON.parse(JSON.stringify(value));
}

/**
 * TasksService contains business logic for tasks.
 * All queries are strictly scoped by workspaceId and projectId to guarantee tenant isolation.
 *
 * This service instruments AuditEvent for:
 * - Task.create
 * - Task.update
 *
 * Audit writes are executed in the same transaction as the data mutation.
 */
@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new task in a project scoped to a workspace,
   * and emit an AuditEvent in the same transaction.
   */
  async create(
    workspaceId: string,
    projectId: string,
    dto: CreateTaskDto,
    audit?: AuditContext,
  ) {
    const project = await this.prisma.client.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found in this workspace');
    }

    const status: TaskStatus = dto.status ?? 'TODO';
    const completedAt = computeCompletedAt(null, status);

    const task = await this.prisma.client.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          workspaceId,
          projectId,
          title: dto.title,
          description: dto.description ?? null,
          status: status as any,
          completedAt,
        },
      });

      // Prisma Json? fields do not accept `null` in create input.
      // For "no before state" we omit the field (undefined).
      await tx.auditEvent.create({
        data: {
          workspaceId,
          actorUserId: audit?.actorUserId ?? null,
          action: 'task.create',
          entityType: 'Task',
          entityId: created.id,
          after: toJsonSafe(created),
          metadata: toJsonSafe({ projectId }),
          ip: audit?.ip ?? null,
          userAgent: audit?.userAgent ?? null,
          requestId: audit?.requestId ?? null,
        },
      });

      return created;
    });

    return task;
  }

  /**
   * Cursor-based list with filters.
   * Supports: take, cursor, q (title contains), status, sortBy, order.
   */
  async list(input: ListTasksInput) {
    const project = await this.prisma.client.project.findFirst({
      where: { id: input.projectId, workspaceId: input.workspaceId },
      select: { id: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found in this workspace');
    }

    const where: any = {
      workspaceId: input.workspaceId,
      projectId: input.projectId,
    };

    if (input.q && input.q.trim()) {
      where.title = { contains: input.q.trim(), mode: 'insensitive' };
    }

    if (input.status) {
      where.status = input.status as any;
    }

    const orderBy: any = { [input.sortBy]: input.order };

    const take = Math.max(1, Math.min(100, input.take));

    // Fetch one extra item to detect nextCursor.
    const rows = input.cursor
      ? await this.prisma.client.task.findMany({
          where,
          orderBy,
          take: take + 1,
          cursor: { id: input.cursor },
          skip: 1,
        })
      : await this.prisma.client.task.findMany({
          where,
          orderBy,
          take: take + 1,
        });

    const hasMore = rows.length > take;
    const items = hasMore ? rows.slice(0, take) : rows;

    const nextCursor = hasMore ? (items[items.length - 1]?.id ?? null) : null;

    return {
      tasks: items,
      page: {
        nextCursor,
        take,
        direction: 'forward' as const,
        sortBy: input.sortBy,
        order: input.order,
      },
    };
  }

  /**
   * Update a task scoped by workspace and project,
   * and emit an AuditEvent in the same transaction.
   */
  async update(
    workspaceId: string,
    projectId: string,
    taskId: string,
    dto: UpdateTaskDto,
    audit?: AuditContext,
  ) {
    const existing = await this.prisma.client.task.findFirst({
      where: { id: taskId, workspaceId, projectId },
    });

    if (!existing) {
      throw new NotFoundException('Task not found in this project/workspace');
    }

    const nextStatus: TaskStatus = (dto.status ??
      (existing as any).status) as TaskStatus;
    const completedAt = computeCompletedAt(
      (existing as any).completedAt ?? null,
      nextStatus,
    );

    const before = toJsonSafe(existing);

    const updated = await this.prisma.client.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: taskId },
        data: {
          title: dto.title ?? (existing as any).title,
          description: dto.description ?? (existing as any).description,
          status: nextStatus as any,
          completedAt,
        },
      });

      await tx.auditEvent.create({
        data: {
          workspaceId,
          actorUserId: audit?.actorUserId ?? null,
          action: 'task.update',
          entityType: 'Task',
          entityId: task.id,
          before,
          after: toJsonSafe(task),
          metadata: toJsonSafe({
            projectId,
            fields: {
              title: dto.title !== undefined,
              description: dto.description !== undefined,
              status: dto.status !== undefined,
            },
          }),
          ip: audit?.ip ?? null,
          userAgent: audit?.userAgent ?? null,
          requestId: audit?.requestId ?? null,
        },
      });

      return task;
    });

    return updated;
  }
}
