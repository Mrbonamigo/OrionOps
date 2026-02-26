import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { prisma } from '@orionops/db';

type ListProjectsInput = {
  workspaceId: string;
  userId: string;

  cursor?: string;
  take: number;
  direction: 'forward' | 'backward';

  q?: string;

  sortBy: 'id' | 'createdAt' | 'name';
  order: 'asc' | 'desc';
};

@Injectable()
export class ProjectsService {
  async list(input: ListProjectsInput) {
    const { workspaceId, userId, cursor, take, direction, q, sortBy, order } =
      input;

    const where = {
      workspaceId,
      workspace: {
        members: {
          some: { userId },
        },
      },
      ...(q
        ? {
            name: {
              contains: q,
              mode: 'insensitive' as const,
            },
          }
        : {}),
    };

    // Prisma cursor requires a unique cursor field.
    // In this first iteration we support cursor pagination by "id" only.
    const useCursorById = sortBy === 'id' && !!cursor;

    const orderBy =
      sortBy === 'name'
        ? { name: order }
        : sortBy === 'createdAt'
          ? { createdAt: order }
          : { id: order };

    const rows = await prisma.project.findMany({
      where,
      orderBy,
      take: take + 1, // fetch one extra to know if there is a next page
      ...(useCursorById
        ? {
            cursor: { id: cursor! },
            skip: 1, // skip the cursor item itself
          }
        : {}),
    });

    const hasMore = rows.length > take;
    const items = hasMore ? rows.slice(0, take) : rows;

    // We only emit nextCursor for id-based cursor pagination.
    // For other sorts, you can still page by "take" + "order" + filters (offset-free is not supported here yet).
    let nextCursor: string | null = null;

    if (sortBy === 'id') {
      // Cursor is the last item's id for forward pagination.
      // For backward pagination we still provide the last id from the returned slice
      // (client logic can decide how to interpret direction).
      if (items.length > 0 && hasMore) {
        nextCursor = items[items.length - 1]!.id;
      }
    }

    return { items, nextCursor };
  }

  async create({
    workspaceId,
    actorUserId,
    name,
    description,
  }: {
    workspaceId: string;
    actorUserId: string;
    name: string;
    description?: string;
  }) {
    // Ensure membership (defense-in-depth; controller guards should already enforce context)
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId: actorUserId },
      },
      select: { id: true },
    });

    if (!membership) {
      throw new ForbiddenException('Access denied to workspace');
    }

    const project = await prisma.project.create({
      data: {
        name,
        description: description ?? null,
        workspaceId,
      },
    });

    return project;
  }

  async get({
    projectId,
    workspaceId,
    actorUserId,
  }: {
    projectId: string;
    workspaceId: string;
    actorUserId: string;
  }) {
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        workspaceId,
        workspace: {
          members: {
            some: {
              userId: actorUserId,
            },
          },
        },
      },
    });

    if (!project) {
      // Do not leak whether the project exists outside the workspace.
      throw new NotFoundException('Project not found');
    }

    return project;
  }
}
