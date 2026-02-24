import { Injectable } from '@nestjs/common';
import { prisma } from '@orionops/db';

@Injectable()
export class ProjectsService {
  async list(workspaceId: string, userId: string) {
    return prisma.project.findMany({
      where: {
        workspaceId,
        workspace: {
          members: {
            some: {
              userId,
            },
          },
        },
      },
    });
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
      throw new Error('Project not found or access denied');
    }

    return project;
  }
}

