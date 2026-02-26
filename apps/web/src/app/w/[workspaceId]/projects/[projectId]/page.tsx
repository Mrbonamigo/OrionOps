// apps/web/src/app/w/[workspaceId]/projects/[projectId]/page.tsx
"use client";

import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CircleDashed,
  CircleOff,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Timer,
  Wand2,
} from "lucide-react";

import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { PageBadge, PageHeader } from "@/components/orion/page-header";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  TasksBoard,
  type TaskLite,
  type TaskStatus,
} from "./_components/tasks-board";

/**
 * Project Tasks Page (List + Board + Details Drawer using shadcn Sheet)
 *
 * Endpoints used:
 * - GET    /api/w/:workspaceId/projects/:projectId/tasks
 * - POST   /api/w/:workspaceId/projects/:projectId/tasks
 * - PATCH  /api/w/:workspaceId/projects/:projectId/tasks/:taskId
 * - PUT    /api/w/:workspaceId/projects/:projectId/tasks/:taskId
 * - DELETE /api/w/:workspaceId/projects/:projectId/tasks/:taskId
 */

type ApiTask = {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  createdAt?: string;
  updatedAt?: string;
  dueAt?: string | null;
  completedAt?: string | null;
};

type TasksResponse = {
  items?: ApiTask[];
  tasks?: ApiTask[];
};

type CreateResponse = { item?: ApiTask };
type UpdateResponse = { item?: ApiTask };

type StatusFilter = "ALL" | TaskStatus;
type SortKey = "NEWEST" | "OLDEST" | "TITLE_ASC";

function toTaskLite(t: ApiTask): TaskLite {
  return {
    id: t.id,
    title: t.title,
    status: t.status,
    description: t.description ?? null,
  };
}

async function fetchTasks(
  workspaceId: string,
  projectId: string,
): Promise<ApiTask[]> {
  const res = await fetch(`/api/w/${workspaceId}/projects/${projectId}/tasks`, {
    method: "GET",
    headers: { "content-type": "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to fetch tasks (${res.status}): ${text || "Unknown error"}`,
    );
  }

  const data = (await res.json()) as TasksResponse;
  return data.items ?? data.tasks ?? [];
}

async function createTask(
  workspaceId: string,
  projectId: string,
  title: string,
): Promise<ApiTask> {
  const res = await fetch(`/api/w/${workspaceId}/projects/${projectId}/tasks`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to create task (${res.status}): ${text || "Unknown error"}`,
    );
  }

  const data = (await res.json()) as CreateResponse;
  if (!data.item) throw new Error("Create task returned no item");
  return data.item;
}

async function patchTaskStatus(
  workspaceId: string,
  projectId: string,
  taskId: string,
  status: TaskStatus,
): Promise<ApiTask> {
  const res = await fetch(
    `/api/w/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    },
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to update task (${res.status}): ${text || "Unknown error"}`,
    );
  }

  const data = (await res.json()) as UpdateResponse;
  if (!data.item) throw new Error("Update returned no item");
  return data.item;
}

async function putTask(
  workspaceId: string,
  projectId: string,
  taskId: string,
  payload: { title?: string; description?: string | null; status?: TaskStatus },
): Promise<ApiTask> {
  const res = await fetch(
    `/api/w/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to save task (${res.status}): ${text || "Unknown error"}`,
    );
  }

  const data = (await res.json()) as UpdateResponse;
  if (!data.item) throw new Error("Save returned no item");
  return data.item;
}

async function deleteTask(
  workspaceId: string,
  projectId: string,
  taskId: string,
): Promise<void> {
  const res = await fetch(
    `/api/w/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
    {
      method: "DELETE",
    },
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to delete task (${res.status}): ${text || "Unknown error"}`,
    );
  }
}

function statusLabel(status: TaskStatus): string {
  switch (status) {
    case "TODO":
      return "To do";
    case "IN_PROGRESS":
      return "In progress";
    case "DONE":
      return "Done";
    case "CANCELED":
      return "Canceled";
    default:
      return status;
  }
}

function statusIcon(status: TaskStatus) {
  switch (status) {
    case "TODO":
      return <CircleDashed className="h-4 w-4" />;
    case "IN_PROGRESS":
      return <Timer className="h-4 w-4" />;
    case "DONE":
      return <CheckCircle2 className="h-4 w-4" />;
    case "CANCELED":
      return <CircleOff className="h-4 w-4" />;
    default:
      return <CircleDashed className="h-4 w-4" />;
  }
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const variant =
    status === "DONE"
      ? "default"
      : status === "IN_PROGRESS"
        ? "secondary"
        : "outline";
  return (
    <Badge variant={variant} className="gap-1">
      {statusIcon(status)}
      {statusLabel(status)}
    </Badge>
  );
}

function Chip({
  label,
  isActive,
  onClick,
  disabled,
  left,
  right,
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
  disabled?: boolean;
  left?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition",
        disabled ? "opacity-60" : "hover:bg-muted/40",
        isActive
          ? "border-border bg-muted/30 text-foreground"
          : "border-border/60 text-muted-foreground",
      )}
    >
      {left ? <span className="text-muted-foreground">{left}</span> : null}
      <span>{label}</span>
      {right ? (
        <span className="rounded-full border border-muted/60 bg-muted/20 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          {right}
        </span>
      ) : null}
    </button>
  );
}

function previewId(id: string) {
  if (id.length <= 10) return id;
  return `${id.slice(0, 8)}…`;
}

type TaskChange = {
  field: "title" | "description" | "status";
  label: string;
  from: string;
  to: string;
};

function computeTaskDiff(before: TaskLite, after: TaskLite): TaskChange[] {
  const changes: TaskChange[] = [];

  if (before.title !== after.title) {
    changes.push({
      field: "title",
      label: "Title",
      from: before.title || "—",
      to: after.title || "—",
    });
  }

  const bDesc = before.description ?? "";
  const aDesc = after.description ?? "";
  if (bDesc !== aDesc) {
    changes.push({
      field: "description",
      label: "Description",
      from: bDesc.trim() ? bDesc : "—",
      to: aDesc.trim() ? aDesc : "—",
    });
  }

  if (before.status !== after.status) {
    changes.push({
      field: "status",
      label: "Status",
      from: statusLabel(before.status),
      to: statusLabel(after.status),
    });
  }

  return changes;
}

/**
 * Recent Entities (shared with layout/command-palette).
 */
type RecentEntity =
  | { kind: "workspace"; id: string; title?: string; href: string; ts: number }
  | {
      kind: "project";
      id: string;
      title?: string;
      workspaceId: string;
      href: string;
      ts: number;
    }
  | {
      kind: "task";
      id: string;
      title?: string;
      workspaceId: string;
      projectId: string;
      href: string;
      ts: number;
    };

const RECENTS_ENTITIES_KEY = "orionops.recents.entities.v1";
const MAX_RECENT_ENTITIES = 10;

function safeReadRecentEntities(): RecentEntity[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENTS_ENTITIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => typeof x === "object" && x) as RecentEntity[];
  } catch {
    return [];
  }
}

function safeWriteRecentEntities(items: RecentEntity[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      RECENTS_ENTITIES_KEY,
      JSON.stringify(items.slice(0, MAX_RECENT_ENTITIES)),
    );
  } catch {
    // ignore
  }
}

function pushRecentEntity(next: RecentEntity) {
  const current = safeReadRecentEntities();
  const key = `${next.kind}:${next.id}:${(next as any).workspaceId ?? ""}:${(next as any).projectId ?? ""}`;
  const filtered = current.filter((x) => {
    const k = `${(x as any).kind}:${(x as any).id}:${(x as any).workspaceId ?? ""}:${(x as any).projectId ?? ""}`;
    return k !== key;
  });
  safeWriteRecentEntities([next, ...filtered]);
}

export default function ProjectTasksPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const params = useParams<{ workspaceId: string; projectId: string }>();
  const workspaceIdRaw = params?.workspaceId;
  const projectIdRaw = params?.projectId;

  const workspaceId = Array.isArray(workspaceIdRaw)
    ? workspaceIdRaw[0]
    : workspaceIdRaw;

  const projectId = Array.isArray(projectIdRaw)
    ? projectIdRaw[0]
    : projectIdRaw;

  const [tab, setTab] = React.useState<"list" | "board">("list");

  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isMutating, setIsMutating] = React.useState(false);

  const [error, setError] = React.useState<string | null>(null);
  const [tasks, setTasks] = React.useState<TaskLite[]>([]);

  const [quickTitle, setQuickTitle] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");
  const [sortKey, setSortKey] = React.useState<SortKey>("NEWEST");

  // Drawer state
  const [open, setOpen] = React.useState(false);
  const [activeTaskId, setActiveTaskId] = React.useState<string | null>(null);

  const activeTask = React.useMemo(() => {
    if (!activeTaskId) return null;
    return tasks.find((t) => t.id === activeTaskId) ?? null;
  }, [tasks, activeTaskId]);

  const [editTitle, setEditTitle] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");
  const [editStatus, setEditStatus] = React.useState<TaskStatus>("TODO");

  const [lastDiff, setLastDiff] = React.useState<TaskChange[] | null>(null);

  const disableControls = isLoading || isRefreshing || isMutating;

  const pendingOpenTaskIdRef = React.useRef<string | null>(null);
  const handledOpenRef = React.useRef(false);

  React.useEffect(() => {
    if (handledOpenRef.current) return;
    const fromUrl = searchParams.get("taskId");
    if (fromUrl) pendingOpenTaskIdRef.current = fromUrl;
  }, [searchParams]);

  React.useEffect(() => {
    if (!workspaceId || !projectId) return;

    // Mark project as recent even before tasks load (title unknown for now).
    pushRecentEntity({
      kind: "project",
      id: projectId,
      workspaceId,
      title: `Project ${projectId}`,
      href: `/w/${workspaceId}/projects/${projectId}`,
      ts: Date.now(),
    });
  }, [workspaceId, projectId]);

  const openTask = React.useCallback(
    (task: TaskLite) => {
      setActiveTaskId(task.id);
      setEditTitle(task.title);
      setEditDescription(task.description ?? "");
      setEditStatus(task.status);
      setLastDiff(null);
      setOpen(true);

      // Store "real" recent task
      pushRecentEntity({
        kind: "task",
        id: task.id,
        title: task.title,
        workspaceId,
        projectId,
        href: `/w/${workspaceId}/projects/${projectId}?taskId=${task.id}`,
        ts: Date.now(),
      });
    },
    [projectId, workspaceId],
  );

  const tryAutoOpenFromUrl = React.useCallback(
    (currentTasks: TaskLite[]) => {
      if (handledOpenRef.current) return;
      const id = pendingOpenTaskIdRef.current;
      if (!id) return;

      const found = currentTasks.find((t) => t.id === id);
      if (!found) return;

      handledOpenRef.current = true;
      pendingOpenTaskIdRef.current = null;

      openTask(found);

      const sp = new URLSearchParams(searchParams.toString());
      sp.delete("taskId");

      const nextUrl = sp.toString()
        ? `/w/${workspaceId}/projects/${projectId}?${sp.toString()}`
        : `/w/${workspaceId}/projects/${projectId}`;

      router.replace(nextUrl);
    },
    [openTask, projectId, router, searchParams, workspaceId],
  );

  const load = React.useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      if (!workspaceId || !projectId) return;

      try {
        setError(null);
        if (mode === "initial") setIsLoading(true);
        if (mode === "refresh") setIsRefreshing(true);

        const items = await fetchTasks(workspaceId, projectId);
        const next = items.map(toTaskLite);

        setTasks(next);
        tryAutoOpenFromUrl(next);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unknown error";
        setError(msg);
        toast.error("Failed to load tasks", { description: msg });
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [workspaceId, projectId, tryAutoOpenFromUrl],
  );

  React.useEffect(() => {
    void load("initial");
  }, [load]);

  const moveTask = React.useCallback(
    async (taskId: string, nextStatus: TaskStatus) => {
      if (!workspaceId || !projectId) return;

      const previous = tasks;
      const beforeTask = tasks.find((t) => t.id === taskId) ?? null;

      setTasks((current) =>
        current.map((t) =>
          t.id === taskId ? { ...t, status: nextStatus } : t,
        ),
      );

      try {
        setIsMutating(true);
        setError(null);

        const updated = await patchTaskStatus(
          workspaceId,
          projectId,
          taskId,
          nextStatus,
        );
        const updatedLite = toTaskLite(updated);

        setTasks((current) =>
          current.map((t) => (t.id === taskId ? updatedLite : t)),
        );

        if (activeTaskId === taskId) {
          setEditStatus(updatedLite.status);
          setEditTitle(updatedLite.title);
          setEditDescription(updatedLite.description ?? "");
          if (beforeTask) setLastDiff(computeTaskDiff(beforeTask, updatedLite));
        }

        toast.success("Task updated", {
          description: `Moved to "${statusLabel(updatedLite.status)}"`,
        });
      } catch (e) {
        setTasks(previous);
        const msg = e instanceof Error ? e.message : "Unknown error";
        setError(msg);
        toast.error("Failed to update task", { description: msg });
      } finally {
        setIsMutating(false);
      }
    },
    [tasks, workspaceId, projectId, activeTaskId],
  );

  const onQuickAdd = React.useCallback(async () => {
    if (!workspaceId || !projectId) return;

    const title = quickTitle.trim();
    if (title.length < 2) {
      setError("Title must be at least 2 characters.");
      toast.error("Invalid title", {
        description: "Use at least 2 characters.",
      });
      return;
    }

    const optimisticId = `optimistic_${Date.now()}`;
    const previous = tasks;

    setTasks((current) => [
      { id: optimisticId, title, status: "TODO", description: null },
      ...current,
    ]);
    setQuickTitle("");

    try {
      setIsMutating(true);
      setError(null);

      const created = await createTask(workspaceId, projectId, title);
      const createdLite = toTaskLite(created);

      setTasks((current) =>
        current.map((t) => (t.id === optimisticId ? createdLite : t)),
      );

      toast.success("Task created");
    } catch (e) {
      setTasks(previous);
      const msg = e instanceof Error ? e.message : "Unknown error";
      setError(msg);
      toast.error("Failed to create task", { description: msg });
    } finally {
      setIsMutating(false);
    }
  }, [quickTitle, tasks, workspaceId, projectId]);

  const onSaveActive = React.useCallback(async () => {
    if (!workspaceId || !projectId) return;
    if (!activeTask) return;

    const nextTitle = editTitle.trim();
    if (nextTitle.length < 2) {
      setError("Title must be at least 2 characters.");
      toast.error("Invalid title", {
        description: "Use at least 2 characters.",
      });
      return;
    }

    const previous = tasks;
    const before = activeTask;

    const optimisticNext: TaskLite = {
      ...before,
      title: nextTitle,
      description: editDescription.trim() || null,
      status: editStatus,
    };

    setTasks((current) =>
      current.map((t) => (t.id === before.id ? optimisticNext : t)),
    );

    try {
      setIsMutating(true);
      setError(null);

      const updated = await putTask(workspaceId, projectId, before.id, {
        title: nextTitle,
        description: editDescription.trim() || null,
        status: editStatus,
      });

      const updatedLite = toTaskLite(updated);

      setTasks((current) =>
        current.map((t) => (t.id === before.id ? updatedLite : t)),
      );

      setLastDiff(computeTaskDiff(before, updatedLite));

      toast.success("Saved", { description: "Task details updated." });

      // bump recents with updated title
      pushRecentEntity({
        kind: "task",
        id: before.id,
        title: updatedLite.title,
        workspaceId,
        projectId,
        href: `/w/${workspaceId}/projects/${projectId}?taskId=${before.id}`,
        ts: Date.now(),
      });
    } catch (e) {
      setTasks(previous);
      const msg = e instanceof Error ? e.message : "Unknown error";
      setError(msg);
      toast.error("Failed to save task", { description: msg });
    } finally {
      setIsMutating(false);
    }
  }, [
    activeTask,
    editTitle,
    editDescription,
    editStatus,
    tasks,
    workspaceId,
    projectId,
  ]);

  const onDeleteActive = React.useCallback(async () => {
    if (!workspaceId || !projectId) return;
    if (!activeTask) return;

    const previous = tasks;

    setTasks((current) => current.filter((t) => t.id !== activeTask.id));
    setOpen(false);

    try {
      setIsMutating(true);
      setError(null);

      await deleteTask(workspaceId, projectId, activeTask.id);
      setActiveTaskId(null);

      toast.success("Deleted", { description: "Task removed." });
    } catch (e) {
      setTasks(previous);
      const msg = e instanceof Error ? e.message : "Unknown error";
      setError(msg);
      toast.error("Failed to delete task", { description: msg });
    } finally {
      setIsMutating(false);
    }
  }, [activeTask, tasks, workspaceId, projectId]);

  const counts = React.useMemo(() => {
    const base = { total: 0, TODO: 0, IN_PROGRESS: 0, DONE: 0, CANCELED: 0 };
    for (const t of tasks) {
      base.total += 1;
      if (t.status === "TODO") base.TODO += 1;
      if (t.status === "IN_PROGRESS") base.IN_PROGRESS += 1;
      if (t.status === "DONE") base.DONE += 1;
      if (t.status === "CANCELED") base.CANCELED += 1;
    }
    return base;
  }, [tasks]);

  const filteredTasks = React.useMemo(() => {
    const q = search.trim().toLowerCase();

    const base = tasks.filter((t) => {
      const matchesStatus =
        statusFilter === "ALL" ? true : t.status === statusFilter;
      const matchesSearch =
        q.length === 0 ? true : t.title.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });

    const sorted = [...base];

    if (sortKey === "TITLE_ASC") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      return sorted;
    }

    if (sortKey === "OLDEST") sorted.reverse();

    return sorted;
  }, [tasks, search, statusFilter, sortKey]);

  const filteredCountLabel = React.useMemo(() => {
    if (statusFilter === "ALL" && search.trim().length === 0) return null;
    return `${filteredTasks.length} result(s)`;
  }, [filteredTasks.length, search, statusFilter]);

  if (!workspaceId || !projectId) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Project"
        title="Tasks"
        badge={<PageBadge>Core Data</PageBadge>}
        description={
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            List + Board + Details drawer. Optimistic moves. Enterprise-ish
            diffs.
          </span>
        }
        metrics={[
          { label: "workspaceId", value: workspaceId, mono: true },
          { label: "projectId", value: projectId, mono: true },
          { label: "total", value: counts.total, mono: true },
        ]}
        actions={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={disableControls}
              onClick={() => void load("refresh")}
              className="gap-2"
            >
              {isRefreshing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={disableControls}
              onClick={() => setTab((t) => (t === "list" ? "board" : "list"))}
            >
              Toggle view
            </Button>
          </div>
        }
      />

      <Card className="rounded-2xl border-muted/60 bg-background/60 backdrop-blur">
        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid gap-3 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <Label className="text-xs text-muted-foreground">Quick add</Label>
              <div className="mt-2 flex gap-2">
                <div className="relative flex-1">
                  <Wand2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void onQuickAdd();
                    }}
                    placeholder="Type a task title and press Enter…"
                    disabled={disableControls}
                    className="pl-9"
                  />
                </div>
                <Button
                  type="button"
                  disabled={disableControls}
                  onClick={() => void onQuickAdd()}
                  className="gap-2"
                >
                  <ArrowRight className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>

            <div className="lg:col-span-4">
              <Label className="text-xs text-muted-foreground">Sort</Label>
              <div className="mt-2">
                <select
                  value={sortKey}
                  disabled={disableControls}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="NEWEST">Newest first</option>
                  <option value="OLDEST">Oldest first</option>
                  <option value="TITLE_ASC">Title (A → Z)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Label className="text-xs text-muted-foreground">Search</Label>
              <div className="mt-2 relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tasks by title…"
                  disabled={disableControls}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">Status</Label>
                <button
                  type="button"
                  disabled={
                    disableControls ||
                    (statusFilter === "ALL" && search.trim().length === 0)
                  }
                  onClick={() => {
                    setStatusFilter("ALL");
                    setSearch("");
                  }}
                  className="text-xs text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
                >
                  Clear
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-2">
                <Chip
                  label="All"
                  isActive={statusFilter === "ALL"}
                  disabled={disableControls}
                  onClick={() => setStatusFilter("ALL")}
                  right={counts.total}
                />
                <Chip
                  label="To do"
                  isActive={statusFilter === "TODO"}
                  disabled={disableControls}
                  onClick={() => setStatusFilter("TODO")}
                  left={statusIcon("TODO")}
                  right={counts.TODO}
                />
                <Chip
                  label="Doing"
                  isActive={statusFilter === "IN_PROGRESS"}
                  disabled={disableControls}
                  onClick={() => setStatusFilter("IN_PROGRESS")}
                  left={statusIcon("IN_PROGRESS")}
                  right={counts.IN_PROGRESS}
                />
                <Chip
                  label="Done"
                  isActive={statusFilter === "DONE"}
                  disabled={disableControls}
                  onClick={() => setStatusFilter("DONE")}
                  left={statusIcon("DONE")}
                  right={counts.DONE}
                />
                <Chip
                  label="Canceled"
                  isActive={statusFilter === "CANCELED"}
                  disabled={disableControls}
                  onClick={() => setStatusFilter("CANCELED")}
                  left={statusIcon("CANCELED")}
                  right={counts.CANCELED}
                />
                {filteredCountLabel ? (
                  <Badge className="rounded-full">{filteredCountLabel}</Badge>
                ) : null}
              </div>
            </div>
          </div>

          {error ? (
            <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="break-words">{error}</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isLoading || isRefreshing}
                  onClick={() => void load("refresh")}
                  className="gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try again
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </Card>

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as any)}
        className="space-y-4"
      >
        <TabsList className="rounded-2xl border bg-card/40">
          <TabsTrigger value="list" className="gap-2">
            List
            <Badge variant="outline" className="text-[10px]">
              {filteredTasks.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="board" className="gap-2">
            Board
            <Badge variant="outline" className="text-[10px]">
              {counts.total}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ) : filteredTasks.length === 0 ? (
            <Card className="rounded-2xl p-6 border-muted/60 bg-background/60 backdrop-blur">
              <div className="space-y-2">
                <h2 className="text-base font-semibold">No matching tasks</h2>
                <p className="text-sm text-muted-foreground">
                  Try changing filters/search, or create a new task with Quick
                  Add.
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={disableControls}
                    onClick={() => {
                      setStatusFilter("ALL");
                      setSearch("");
                    }}
                  >
                    Reset filters
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {filteredTasks.map((t) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                  >
                    <Card
                      className={cn(
                        "rounded-2xl p-0 border-muted/60 bg-background/60 backdrop-blur",
                        "hover:border-blue-600/15 hover:bg-blue-600/5 transition",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => openTask(t)}
                        className="flex w-full items-start justify-between gap-4 p-4 text-left"
                      >
                        <div className="min-w-0 space-y-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <p
                              className={cn(
                                "text-sm truncate",
                                t.status === "CANCELED" &&
                                  "text-muted-foreground line-through",
                              )}
                            >
                              {t.title}
                            </p>
                            <StatusBadge status={t.status} />
                          </div>

                          {t.description ? (
                            <p className="line-clamp-2 text-xs text-muted-foreground">
                              {t.description}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground/70">
                              No description
                            </p>
                          )}

                          <div className="text-xs text-muted-foreground">
                            id:{" "}
                            <span className="font-mono">{previewId(t.id)}</span>
                          </div>
                        </div>

                        <Badge variant="outline" className="shrink-0">
                          Open
                        </Badge>
                      </button>

                      <Separator />

                      <div className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-2">
                          {t.status !== "TODO" ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isMutating}
                              onClick={() => void moveTask(t.id, "TODO")}
                            >
                              To do
                            </Button>
                          ) : null}
                          {t.status !== "IN_PROGRESS" ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isMutating}
                              onClick={() => void moveTask(t.id, "IN_PROGRESS")}
                            >
                              Doing
                            </Button>
                          ) : null}
                          {t.status !== "DONE" ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isMutating}
                              onClick={() => void moveTask(t.id, "DONE")}
                            >
                              Done
                            </Button>
                          ) : null}
                          {t.status !== "CANCELED" ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isMutating}
                              onClick={() => void moveTask(t.id, "CANCELED")}
                            >
                              Cancel
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </TabsContent>

        <TabsContent value="board">
          {isLoading ? (
            <div className="grid gap-4 lg:grid-cols-4">
              <Skeleton className="h-[420px] w-full rounded-2xl" />
              <Skeleton className="h-[420px] w-full rounded-2xl" />
              <Skeleton className="h-[420px] w-full rounded-2xl" />
              <Skeleton className="h-[420px] w-full rounded-2xl" />
            </div>
          ) : (
            <TasksBoard
              tasks={filteredTasks}
              onMove={moveTask}
              isMutating={isMutating}
              onOpen={openTask}
            />
          )}
        </TabsContent>
      </Tabs>

      <Sheet
        open={open && !!activeTask}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setActiveTaskId(null);
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-xl">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <span className="truncate">{activeTask?.title ?? "Task"}</span>
              {activeTask ? <StatusBadge status={activeTask.status} /> : null}
            </SheetTitle>
            <SheetDescription>
              Edit details, status, and delete.
            </SheetDescription>
          </SheetHeader>

          {lastDiff && lastDiff.length > 0 ? (
            <div className="mt-5 rounded-2xl border border-muted/60 bg-muted/10 p-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="h-4 w-4 text-muted-foreground" />
                Task fields changed
              </div>
              <div className="mt-3 space-y-2">
                {lastDiff.map((c) => (
                  <div
                    key={c.field}
                    className="rounded-xl border border-muted/60 bg-background/60 p-3"
                  >
                    <div className="text-xs text-muted-foreground">
                      {c.label}
                    </div>
                    <div className="mt-1 text-sm">
                      <span className="text-muted-foreground">{c.from}</span>{" "}
                      <span className="text-muted-foreground/50">→</span>{" "}
                      <span className="text-foreground">{c.to}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-6 space-y-5">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                disabled={isMutating}
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                disabled={isMutating}
                rows={6}
                placeholder="Write a short description..."
              />
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={editStatus === "TODO" ? "default" : "secondary"}
                  disabled={isMutating}
                  onClick={() => setEditStatus("TODO")}
                  className="gap-2"
                >
                  {statusIcon("TODO")}
                  To do
                </Button>
                <Button
                  type="button"
                  variant={
                    editStatus === "IN_PROGRESS" ? "default" : "secondary"
                  }
                  disabled={isMutating}
                  onClick={() => setEditStatus("IN_PROGRESS")}
                  className="gap-2"
                >
                  {statusIcon("IN_PROGRESS")}
                  Doing
                </Button>
                <Button
                  type="button"
                  variant={editStatus === "DONE" ? "default" : "secondary"}
                  disabled={isMutating}
                  onClick={() => setEditStatus("DONE")}
                  className="gap-2"
                >
                  {statusIcon("DONE")}
                  Done
                </Button>
                <Button
                  type="button"
                  variant={editStatus === "CANCELED" ? "default" : "secondary"}
                  disabled={isMutating}
                  onClick={() => setEditStatus("CANCELED")}
                  className="gap-2"
                >
                  {statusIcon("CANCELED")}
                  Canceled
                </Button>
              </div>
            </div>

            <Separator />

            <SheetFooter className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-2">
                <Button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void onSaveActive()}
                  className="gap-2"
                >
                  {isMutating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Save
                </Button>

                <SheetClose asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isMutating}
                  >
                    Close
                  </Button>
                </SheetClose>
              </div>

              <Button
                type="button"
                variant="destructive"
                disabled={isMutating}
                onClick={() => void onDeleteActive()}
              >
                Delete
              </Button>
            </SheetFooter>
          </div>

          <div className="mt-6 rounded-2xl border border-muted/60 bg-background/50 p-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>
                Tip: open the Command Palette with{" "}
                <span className="font-mono">Ctrl/⌘ + K</span> and jump anywhere.
              </span>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
