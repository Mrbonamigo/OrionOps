import { Injectable } from '@nestjs/common';
import { prisma } from '@orionops/db';

@Injectable()
export class WorkspacesService {
  async list(userId: string) {
    return prisma.workspace.findMany({
      where: {
        members: {
          some: {
            userId,
          },
        },
      },
    });
  }

  async create({ actorUserId, name }: { actorUserId: string; name: string }) {
    const workspace = await prisma.workspace.create({
      data: {
        name,
        members: {
          create: {
            userId: actorUserId,
            role: 'OWNER',
          },
        },
      },
    });

    return workspace;
  }

  async get({
    workspaceId,
    actorUserId,
  }: {
    workspaceId: string;
    actorUserId: string;
  }) {
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          where: { userId: actorUserId },
        },
      },
    });

    if (!workspace || workspace.members.length === 0) {
      throw new Error('Workspace not found or access denied');
    }

    return workspace;
  }
}

