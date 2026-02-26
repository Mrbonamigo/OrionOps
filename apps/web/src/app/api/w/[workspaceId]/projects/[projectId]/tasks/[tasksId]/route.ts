// apps/web/src/app/api/w/[workspaceId]/projects/[projectId]/tasks/[taskId]/route.ts

import { NextResponse } from "next/server";
import { TaskStatus, prisma } from "@orionops/db";

/**
 * PATCH /api/w/:workspaceId/projects/:projectId/tasks/:taskId
 *
 * Body:
 * - { status: "TODO" | "IN_PROGRESS" | "DONE" | "CANCELED" }
 *
 * Behavior:
 * - Enforces that the task belongs to (workspaceId, projectId).
 * - Updates completedAt automatically for DONE, clears it otherwise.
 *
 * Security notes:
 * - This route enforces scoping, but not membership permissions.
 *   Add auth/RBAC checks before allowing mutations.
 */

type RouteParams = {
  params: {
    workspaceId: string;
    projectId: string;
    taskId: string;
  };
};

type PatchBody = {
  status?: TaskStatus;
};

function isTaskStatus(value: unknown): value is TaskStatus {
  return (
    value === TaskStatus.TODO ||
    value === TaskStatus.IN_PROGRESS ||
    value === TaskStatus.DONE ||
    value === TaskStatus.CANCELED
  );
}

export async function PATCH(req: Request, { params }: RouteParams) {
  const { workspaceId, projectId, taskId } = params;

  if (!workspaceId || !projectId || !taskId) {
    return NextResponse.json(
      { message: "Missing workspaceId, projectId, or taskId" },
      { status: 400 },
    );
  }

  let body: PatchBody;
  try {
    body = (await req.json()) as PatchBody;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  if (!isTaskStatus(body.status)) {
    return NextResponse.json({ message: "Invalid status" }, { status: 422 });
  }

  // Ensure the project belongs to the workspace.
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      workspaceId,
    },
    select: { id: true },
  });

  if (!project) {
    return NextResponse.json(
      { message: "Project not found in workspace" },
      { status: 404 },
    );
  }

  // Ensure the task belongs to the workspace + project.
  const existing = await prisma.task.findFirst({
    where: {
      id: taskId,
      workspaceId,
      projectId,
    },
    select: {
      id: true,
      status: true,
      completedAt: true,
    },
  });

  if (!existing) {
    return NextResponse.json(
      { message: "Task not found in project/workspace" },
      { status: 404 },
    );
  }

  const nextStatus = body.status;
  const now = new Date();

  const nextCompletedAt = nextStatus === TaskStatus.DONE ? now : null;

  const updated = await prisma.task.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      completedAt: nextCompletedAt,
    },
    select: {
      id: true,
      title: true,
      status: true,
      dueAt: true,
      completedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ item: updated }, { status: 200 });
}
