// apps/web/src/app/api/w/[workspaceId]/projects/[projectId]/tasks/route.ts

import { NextResponse } from "next/server";
import { TaskStatus, prisma } from "@orionops/db";


/**
 * /api/w/:workspaceId/projects/:projectId/tasks
 *
 * GET  -> list tasks for a project scoped to workspace
 * POST -> create a task in a project scoped to workspace
 *
 * Security notes:
 * - This route enforces workspace/project scoping at the database level.
 * - It does NOT enforce authentication/authorization by itself.
 *   Plug your auth + RBAC here (WorkspaceMember + permissions).
 */

type RouteParams = {
  params: {
    workspaceId: string;
    projectId: string;
  };
};

type PostBody = {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  dueAt?: string | null; // ISO string
};

function isTaskStatus(value: unknown): value is TaskStatus {
  return (
    value === TaskStatus.TODO ||
    value === TaskStatus.IN_PROGRESS ||
    value === TaskStatus.DONE ||
    value === TaskStatus.CANCELED
  );
}

function parseOptionalISODate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

export async function GET(_req: Request, { params }: RouteParams) {
  const { workspaceId, projectId } = params;

  if (!workspaceId || !projectId) {
    return NextResponse.json(
      { message: "Missing workspaceId or projectId" },
      { status: 400 },
    );
  }

  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true },
  });

  if (!project) {
    return NextResponse.json(
      { message: "Project not found in workspace" },
      { status: 404 },
    );
  }

  const tasks = await prisma.task.findMany({
    where: { workspaceId, projectId },
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      dueAt: true,
      completedAt: true,
    },
  });

  return NextResponse.json({ items: tasks }, { status: 200 });
}

export async function POST(req: Request, { params }: RouteParams) {
  const { workspaceId, projectId } = params;

  if (!workspaceId || !projectId) {
    return NextResponse.json(
      { message: "Missing workspaceId or projectId" },
      { status: 400 },
    );
  }

  let body: PostBody;
  try {
    body = (await req.json()) as PostBody;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const title = (body.title ?? "").trim();
  if (title.length < 2) {
    return NextResponse.json(
      { message: "Title must be at least 2 characters" },
      { status: 422 },
    );
  }

  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true },
  });

  if (!project) {
    return NextResponse.json(
      { message: "Project not found in workspace" },
      { status: 404 },
    );
  }

  const status =
    body.status && isTaskStatus(body.status) ? body.status : TaskStatus.TODO;

  const dueAt = parseOptionalISODate(body.dueAt);

  const created = await prisma.task.create({
    data: {
      workspaceId,
      projectId,
      title,
      description: body.description ?? null,
      status,
      dueAt,
      completedAt: status === TaskStatus.DONE ? new Date() : null,
    },
    select: {
      id: true,
      title: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      dueAt: true,
      completedAt: true,
    },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
