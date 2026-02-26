import { Prisma, TaskStatus } from "@prisma/client";
import { getPrisma } from "./client";

function isoDaysFromNow(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function pick<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function main() {
  const prisma = getPrisma();

  const DEMO = {
    workspaceName: "Seed — OrionOps Demo",
    userEmail: "demo@orionops.local",
    userName: "Demo User",
    projects: [
      {
        name: "Core Data — Projects",
        description: "Seeded demo project to test pagination + CRUD.",
      },
      {
        name: "Core Data — Tasks",
        description: "Seeded demo project to test Tasks UI + Audit trail.",
      },
    ],
  };

  // 1) Cleanup only previous demo workspace (safe + repeatable)
  const existing = await prisma.workspace.findFirst({
    where: { name: DEMO.workspaceName },
    select: { id: true },
  });

  if (existing) {
    console.log(`[seed] Deleting existing demo workspace: ${existing.id}`);
    await prisma.workspace.delete({ where: { id: existing.id } });
  }

  // 2) Ensure demo user exists (idempotent)
  const user = await prisma.user.upsert({
    where: { email: DEMO.userEmail },
    update: {
      name: DEMO.userName,
      emailVerified: true,
      updatedAt: new Date(),
    },
    create: {
      email: DEMO.userEmail,
      name: DEMO.userName,
      emailVerified: true,
    },
    select: { id: true, email: true, name: true },
  });

  // 3) Create demo workspace + membership
  const workspace = await prisma.workspace.create({
    data: {
      name: DEMO.workspaceName,
      members: {
        create: {
          userId: user.id,
          role: "OWNER",
        },
      },
    },
    select: { id: true, name: true },
  });

  // 4) Create projects
  const createdProjects: Array<{ id: string; name: string }> = [];
  for (const p of DEMO.projects) {
    const proj = await prisma.project.create({
      data: {
        workspaceId: workspace.id,
        name: p.name,
        description: p.description,
      },
      select: { id: true, name: true },
    });
    createdProjects.push(proj);
  }

  // 5) Create tasks for each project
  const statusPool: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE", "CANCELED"];

  const tasks: Array<{
    id: string;
    projectId: string;
    title: string;
    description: string | null;
    status: TaskStatus;
    dueAt: Date | null;
    completedAt: Date | null;
    createdAt: Date;
  }> = [];

  for (const proj of createdProjects) {
    const count = proj.name.includes("Tasks") ? 18 : 10;

    for (let i = 1; i <= count; i++) {
      const status = pick(statusPool);

      const dueAt =
        status === "DONE" || status === "CANCELED"
          ? null
          : new Date(isoDaysFromNow(pick([1, 2, 3, 5, 8, 13])));

      const completedAt =
        status === "DONE"
          ? new Date(isoDaysFromNow(-pick([0, 1, 2, 3])))
          : null;

      const t = await prisma.task.create({
        data: {
          workspaceId: workspace.id,
          projectId: proj.id,
          title: `Task #${i} — ${proj.name}`,
          description:
            i % 3 === 0
              ? "Seeded task description: validate UX, filters, pagination, and audit."
              : null,
          status,
          dueAt,
          completedAt,
        },
        select: {
          id: true,
          projectId: true,
          title: true,
          description: true,
          status: true,
          dueAt: true,
          completedAt: true,
          createdAt: true,
        },
      });

      tasks.push(t);
    }
  }

  // 6) Create audit events (so Activity UI is not empty)
  // We write metadata.projectId to match the project-scoped query.
  const now = new Date();
  const requestId = "seed";

  // "Create" events for first N tasks
  const createEventsFor = tasks.slice(0, 16);
  for (const t of createEventsFor) {
    await prisma.auditEvent.create({
      data: {
        workspaceId: workspace.id,
        actorUserId: user.id,
        action: "task.create",
        entityType: "Task",
        entityId: t.id,
        // before omitted on create
        after: {
          title: t.title,
          description: t.description,
          status: t.status,
          dueAt: t.dueAt ? t.dueAt.toISOString() : null,
          completedAt: t.completedAt ? t.completedAt.toISOString() : null,
        } as Prisma.InputJsonValue,
        metadata: {
          projectId: t.projectId,
          source: "seed",
        } as Prisma.InputJsonValue,
        requestId,
        createdAt: now,
      },
    });
  }

  // "Update" events for a couple tasks (simulate real diffs)
  const updateCandidates = tasks.filter((t) => t.status !== "DONE").slice(0, 3);

  for (const t of updateCandidates) {
    const before = {
      title: t.title,
      description: t.description,
      status: t.status,
      dueAt: t.dueAt ? t.dueAt.toISOString() : null,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    };

    // Only produce statuses we want to simulate here
    const nextStatus: "IN_PROGRESS" | "CANCELED" =
      t.status === "TODO" ? "IN_PROGRESS" : "CANCELED";

    const after = {
      ...before,
      status: nextStatus,
      // For IN_PROGRESS or CANCELED, completedAt should be null (mirrors backend semantics)
      completedAt: null,
    };

    await prisma.auditEvent.create({
      data: {
        workspaceId: workspace.id,
        actorUserId: user.id,
        action: "task.update",
        entityType: "Task",
        entityId: t.id,
        before: before as Prisma.InputJsonValue,
        after: after as Prisma.InputJsonValue,
        metadata: {
          projectId: t.projectId,
          source: "seed",
        } as Prisma.InputJsonValue,
        requestId,
        createdAt: new Date(now.getTime() + 1000), // tiny offset
      },
    });
  }

  console.log("");
  console.log("✅ Seed completed");
  console.log(`workspaceId: ${workspace.id}`);
  console.log(`demo user:   ${user.email}`);
  console.log("projects:");
  for (const p of createdProjects) {
    console.log(`- ${p.name}: ${p.id}`);
  }

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error("❌ Seed failed");
  console.error(err);
  try {
    const prisma = getPrisma();
    await prisma.$disconnect();
  } catch {
    // ignore
  }
  process.exit(1);
});
