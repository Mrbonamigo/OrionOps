/* eslint-disable no-console */

import { PrismaClient, TaskStatus, WorkspaceRole } from "@prisma/client";

/**
 * OrionOps demo seed (deterministic-ish, idempotent enough for dev).
 *
 * Env:
 * - DEMO_WORKSPACE_NAME: optional (default: "Orbital Ops (Demo)")
 * - DEMO_USER_EMAIL: optional (if provided, creates/uses a User and ensures membership OWNER)
 *
 * This seed matches the provided Prisma schema:
 * - Workspace: { id, name, createdAt, updatedAt }
 * - Project:   { id, workspaceId, name, description?, createdAt, updatedAt }
 * - Task:      { id, workspaceId, projectId, title, description?, status, dueAt?, completedAt?, createdAt, updatedAt }
 *
 * Notes:
 * - Workspace has no unique fields (e.g. slug). We find by a "demo name" and reuse it if it exists.
 * - Project has no unique compound either. We find by (workspaceId + name) and reuse if it exists.
 * - For idempotency, we delete tasks only from the demo projects we manage.
 * - If DEMO_USER_EMAIL is provided, we create/attach a user and ensure workspace membership.
 */

const prisma = new PrismaClient();

type DemoProjectSeed = {
  name: string;
  description: string;
  tasksPerProject: number;
};

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function envString(key: string): string | undefined {
  const v = process.env[key];
  if (!v) return undefined;
  const t = v.trim();
  return t.length ? t : undefined;
}

async function getOrCreateDemoWorkspace() {
  const DEMO_WORKSPACE_NAME =
    envString("DEMO_WORKSPACE_NAME") ?? "Orbital Ops (Demo)";

  const existing = await prisma.workspace.findFirst({
    where: { name: DEMO_WORKSPACE_NAME },
    orderBy: { createdAt: "asc" },
  });

  if (existing) return existing;

  return prisma.workspace.create({
    data: { name: DEMO_WORKSPACE_NAME },
  });
}

async function getOrCreateDemoUser() {
  const email = envString("DEMO_USER_EMAIL");
  if (!email) return null;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;

  // Minimal user record. Auth providers can attach accounts later.
  return prisma.user.create({
    data: {
      email,
      emailVerified: true,
      name: "Demo User",
    },
  });
}

async function ensureDemoMembership(workspaceId: string, userId: string) {
  const existing = await prisma.workspaceMember.findFirst({
    where: { workspaceId, userId },
  });

  if (existing) {
    // Upgrade role to OWNER for demo if needed
    if (existing.role !== WorkspaceRole.OWNER) {
      await prisma.workspaceMember.update({
        where: { id: existing.id },
        data: { role: WorkspaceRole.OWNER },
      });
    }
    return;
  }

  await prisma.workspaceMember.create({
    data: {
      workspaceId,
      userId,
      role: WorkspaceRole.OWNER,
    },
  });
}

async function getOrCreateDemoProjects(workspaceId: string) {
  const seeds: DemoProjectSeed[] = [
    {
      name: "Mission Control",
      description:
        "High-level planning, execution, and coordination of operational tasks.",
      tasksPerProject: 20,
    },
    {
      name: "Fleet Maintenance",
      description:
        "Keeping systems healthy, predictable, and boring (the good kind of boring).",
      tasksPerProject: 18,
    },
    {
      name: "Incident Response",
      description: "When things go *weird*, we get calm, fast, and forensic.",
      tasksPerProject: 22,
    },
  ];

  const projects: Array<{ id: string; name: string }> = [];

  for (const seed of seeds) {
    const existing = await prisma.project.findFirst({
      where: { workspaceId, name: seed.name },
      orderBy: { createdAt: "asc" },
    });

    if (existing) {
      const updated = await prisma.project.update({
        where: { id: existing.id },
        data: { description: seed.description },
      });
      projects.push({ id: updated.id, name: updated.name });
      continue;
    }

    const created = await prisma.project.create({
      data: {
        workspaceId,
        name: seed.name,
        description: seed.description,
      },
    });

    projects.push({ id: created.id, name: created.name });
  }

  return { projects, seeds };
}

async function resetDemoTasks(workspaceId: string, projectIds: string[]) {
  // Safety: only delete tasks inside the demo workspace AND inside the demo projects.
  await prisma.task.deleteMany({
    where: {
      workspaceId,
      projectId: { in: projectIds },
    },
  });
}

async function createDemoTasks(
  workspaceId: string,
  projects: Array<{ id: string; name: string }>,
  seeds: DemoProjectSeed[],
) {
  const titles = [
    "Implement optimistic status updates",
    "Add cursor pagination UI polish",
    "Harden workspace isolation checks",
    "Refine error mapping and requestId surfacing",
    "Add keyboard shortcuts (later)",
    "Improve empty states copy and hierarchy",
    "Add quick actions in list + board",
    "Validate edge cases in task transitions",
    "Create demo dataset for portfolio",
    "Audit task status changes in events trail",
  ];

  const descriptions = [
    "Keep it deterministic and testable.",
    "Make it feel premium, not just functional.",
    "Prefer boring solutions over clever ones.",
    "Ship something you can demo in 30 seconds.",
    "Reduce ambiguity in UX and error states.",
  ];

  const statuses: TaskStatus[] = [
    TaskStatus.TODO,
    TaskStatus.IN_PROGRESS,
    TaskStatus.DONE,
    TaskStatus.CANCELED,
  ];

  const now = new Date();
  let createdCount = 0;

  for (let pIndex = 0; pIndex < projects.length; pIndex++) {
    const project = projects[pIndex];
    const seed = seeds.find((s) => s.name === project.name);
    const count = seed?.tasksPerProject ?? 18;

    const rows: Array<{
      workspaceId: string;
      projectId: string;
      title: string;
      description: string;
      status: TaskStatus;
      dueAt: Date | null;
      completedAt: Date | null;
    }> = [];

    for (let i = 0; i < count; i++) {
      const status = pick(statuses, i + project.name.length);

      const title = `${pick(titles, i)} #${i + 1}`;
      const description = `${pick(descriptions, i)} (${project.name})`;

      const dueAt =
        status === TaskStatus.DONE || status === TaskStatus.CANCELED
          ? null
          : addDays(now, ((i % 7) + 1) * 2);

      const completedAt =
        status === TaskStatus.DONE ? addDays(now, -((i % 10) + 1)) : null;

      rows.push({
        workspaceId,
        projectId: project.id,
        title,
        description,
        status,
        dueAt,
        completedAt,
      });
    }

    const result = await prisma.task.createMany({
      data: rows,
    });

    createdCount += result.count;
  }

  return createdCount;
}

async function main() {
  const workspace = await getOrCreateDemoWorkspace();

  const demoUser = await getOrCreateDemoUser();
  if (demoUser) {
    await ensureDemoMembership(workspace.id, demoUser.id);
  }

  const { projects, seeds } = await getOrCreateDemoProjects(workspace.id);

  await resetDemoTasks(
    workspace.id,
    projects.map((p) => p.id),
  );

  const tasksCreated = await createDemoTasks(workspace.id, projects, seeds);

  console.log("✅ Demo seed completed");
  console.log(`Workspace: ${workspace.name} (${workspace.id})`);
  console.log(`Projects:  ${projects.length}`);
  console.log(`Tasks:     ${tasksCreated}`);
  if (demoUser) {
    console.log(`Demo user:  ${demoUser.email} (${demoUser.id})`);
  } else {
    console.log(
      "Demo user:  (skipped) set DEMO_USER_EMAIL to create membership",
    );
  }
}

main()
  .catch((e) => {
    console.error("❌ Demo seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
