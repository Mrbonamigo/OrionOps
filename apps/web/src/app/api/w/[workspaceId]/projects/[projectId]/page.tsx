// apps/web/src/app/w/[workspaceId]/projects/[projectId]/page.tsx
"use client";

import * as React from "react";
import { useParams } from "next/navigation";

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

import { toast } from "sonner";
import { cn } from "@/lib/utils";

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

type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "CANCELED";

type TaskLite = {
  id: string;
  title: string;
  status: TaskStatus;
  description?: string | null;
};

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
  return { id: t.id, title: t.title, status: t.status, description: t.description ?? null };
}

async function fetchTasks(workspaceId: string, projectId: string): Promise<ApiTask[]> {
  const res = await fetch(`/api/w/${workspaceId}/projects/${projectId}/tasks`, {
    method: "GET",
    headers: { "content-type": "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to fetch tasks (${res.status}): ${text || "Unknown error"}`);
  }

  const data = (await res.json()) as TasksResponse;
  return data.items ?? data.tasks ?? [];
}

async function createTask(workspaceId: string, projectId: string, title: string): Promise<ApiTask> {
  const res = await fetch(`/api/w/${workspaceId}/projects/${projectId}/tasks`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to create task (${res.status}): ${text || "Unknown error"}`);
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
  const res = await fetch(`/api/w/${workspaceId}/projects/${projectId}/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to update task (${res.status}): ${text || "Unknown error"}`);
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
  const res = await fetch(`/api/w/${workspaceId}/projects/${projectId}/tasks/${taskId}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to save task (${res.status}): ${text || "Unknown error"}`);
  }

  const data = (await res.json()) as UpdateResponse;
  if (!data.item) throw new Error("Save returned no item");
  return data.item;
}

async function deleteTask(workspaceId: string, projectId: string, taskId: string): Promise<void> {
  const res = await fetch(`/api/w/${workspaceId}/projects/${projectId}/tasks/${taskId}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to delete task (${res.status}): ${text || "Unknown error"}`);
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

function StatusBadge({ status }: { status: TaskStatus }) {
  const variant =
    status === "DONE" ? "default" : status === "IN_PROGRESS" ? "secondary" : "outline";
  return <Badge variant={variant}>{statusLabel(status)}</Badge>;
}

function Chip({
                label,
                isActive,
                onClick,
                disabled,
              }: {
  label: string;
  isActive: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs transition",
        disabled ? "opacity-60" : "hover:bg-muted",
        isActive ? "border-border bg-muted text-foreground" : "border-border/60 text-muted-foreground",
      )}
    >
      {label}
    </button>
  );
}

function TasksBoard({
                      tasks,
                      onMove,
                      isMutating,
                      onOpen,
                    }: {
  tasks: TaskLite[];
  onMove: (taskId: string, status: TaskStatus) => void;
  isMutating: boolean;
  onOpen: (task: TaskLite) => void;
}) {
  const columns: Array<{ key: TaskStatus; title: string; subtle?: boolean }> = [
    { key: "TODO", title: "To do" },
    { key: "IN_PROGRESS", title: "In progress" },
    { key: "DONE", title: "Done" },
    { key: "CANCELED", title: "Canceled", subtle: true },
  ];

  const grouped = React.useMemo(() => {
    const base: Record<TaskStatus, TaskLite[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: [],
      CANCELED: [],
    };
    for (const t of tasks) base[t.status].push(t);
    return base;
  }, [tasks]);

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {columns.map((col) => {
        const list = grouped[col.key];

        return (
          <section key={col.key} className="space-y-3">
            <header className="flex items-center justify-between">
              <h3 className={cn("text-sm font-medium", col.subtle && "text-muted-foreground")}>
                {col.title}
              </h3>
              <Badge variant="outline">{list.length}</Badge>
            </header>

            <div className="space-y-3 rounded-2xl border bg-card p-3">
              {list.length === 0 ? (
                <div className="rounded-xl border border-dashed p-4 text-xs text-muted-foreground">
                  Nothing here yet.
                </div>
              ) : null}

              {list.map((t) => (
                <Card key={t.id} className="rounded-2xl p-3">
                  <button type="button" onClick={() => onOpen(t)} className="w-full text-left">
                    <div className="flex items-start justify-between gap-3">
                      <p
                        className={cn(
                          "text-sm",
                          t.status === "CANCELED" && "text-muted-foreground line-through",
                        )}
                      >
                        {t.title}
                      </p>
                      <StatusBadge status={t.status} />
                    </div>

                    {t.description ? (
                      <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                        {t.description}
                      </p>
                    ) : null}
                  </button>

                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    {t.status !== "TODO" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isMutating}
                        onClick={() => onMove(t.id, "TODO")}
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
                        onClick={() => onMove(t.id, "IN_PROGRESS")}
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
                        onClick={() => onMove(t.id, "DONE")}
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
                        onClick={() => onMove(t.id, "CANCELED")}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default function ProjectTasksPage() {
  const params = useParams<{ workspaceId: string; projectId: string }>();
  const workspaceId = params.workspaceId;
  const projectId = params.projectId;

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

  const disableControls = isLoading || isRefreshing || isMutating;

  const openTask = React.useCallback((task: TaskLite) => {
    setActiveTaskId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description ?? "");
    setEditStatus(task.status);
    setOpen(true);
  }, []);

  const load = React.useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      try {
        setError(null);
        if (mode === "initial") setIsLoading(true);
        if (mode === "refresh") setIsRefreshing(true);

        const items = await fetchTasks(workspaceId, projectId);
        setTasks(items.map(toTaskLite));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unknown error";
        setError(msg);
        toast.error("Failed to load tasks", { description: msg });
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [workspaceId, projectId],
  );

  React.useEffect(() => {
    void load("initial");
  }, [load]);

  const moveTask = React.useCallback(
    async (taskId: string, nextStatus: TaskStatus) => {
      const previous = tasks;

      setTasks((current) =>
        current.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
      );

      try {
        setIsMutating(true);
        setError(null);

        const updated = await patchTaskStatus(workspaceId, projectId, taskId, nextStatus);
        const updatedLite = toTaskLite(updated);

        setTasks((current) => current.map((t) => (t.id === taskId ? updatedLite : t)));

        if (activeTaskId === taskId) {
          setEditStatus(updatedLite.status);
          setEditTitle(updatedLite.title);
          setEditDescription(updatedLite.description ?? "");
        }

        toast.success("Task updated", { description: `Moved to "${statusLabel(updatedLite.status)}"` });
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
    const title = quickTitle.trim();
    if (title.length < 2) {
      setError("Title must be at least 2 characters.");
      toast.error("Invalid title", { description: "Use at least 2 characters." });
      return;
    }

    const optimisticId = `optimistic_${Date.now()}`;
    const previous = tasks;

    setTasks((current) => [{ id: optimisticId, title, status: "TODO", description: null }, ...current]);
    setQuickTitle("");

    try {
      setIsMutating(true);
      setError(null);

      const created = await createTask(workspaceId, projectId, title);
      const createdLite = toTaskLite(created);

      setTasks((current) => current.map((t) => (t.id === optimisticId ? createdLite : t)));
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
    if (!activeTask) return;

    const nextTitle = editTitle.trim();
    if (nextTitle.length < 2) {
      setError("Title must be at least 2 characters.");
      toast.error("Invalid title", { description: "Use at least 2 characters." });
      return;
    }

    const previous = tasks;

    setTasks((current) =>
      current.map((t) =>
        t.id === activeTask.id
          ? { ...t, title: nextTitle, description: editDescription.trim() || null, status: editStatus }
          : t,
      ),
    );

    try {
      setIsMutating(true);
      setError(null);

      const updated = await putTask(workspaceId, projectId, activeTask.id, {
        title: nextTitle,
        description: editDescription.trim() || null,
        status: editStatus,
      });

      const updatedLite = toTaskLite(updated);
      setTasks((current) => current.map((t) => (t.id === activeTask.id ? updatedLite : t)));

      toast.success("Saved", { description: "Task details updated." });
    } catch (e) {
      setTasks(previous);
      const msg = e instanceof Error ? e.message : "Unknown error";
      setError(msg);
      toast.error("Failed to save task", { description: msg });
    } finally {
      setIsMutating(false);
    }
  }, [activeTask, editTitle, editDescription, editStatus, tasks, workspaceId, projectId]);

  const onDeleteActive = React.useCallback(async () => {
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
      switch (t.status) {
        case "TODO":
          base.TODO += 1;
          break;
        case "IN_PROGRESS":
          base.IN_PROGRESS += 1;
          break;
        case "DONE":
          base.DONE += 1;
          break;
        case "CANCELED":
          base.CANCELED += 1;
          break;
        default:
          break;
      }
    }
    return base;
  }, [tasks]);

  const filteredTasks = React.useMemo(() => {
    const q = search.trim().toLowerCase();

    const base = tasks.filter((t) => {
      const matchesStatus = statusFilter === "ALL" ? true : t.status === statusFilter;
      const matchesSearch = q.length === 0 ? true : t.title.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });

    const sorted = [...base];
    if (sortKey === "OLDEST") sorted.reverse();
    if (sortKey === "TITLE_ASC") sorted.sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  }, [tasks, search, statusFilter, sortKey]);

  const filteredCountLabel = React.useMemo(() => {
    if (statusFilter === "ALL" && search.trim().length === 0) return null;
    return `${filteredTasks.length} result(s)`;
  }, [filteredTasks.length, search, statusFilter]);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border bg-card/40 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Project</p>
            <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
            <p className="text-sm text-muted-foreground">Sheet drawer + Sonner notifications.</p>

            <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">Total: {counts.total}</Badge>
              <Badge variant="outline">To do: {counts.TODO}</Badge>
              <Badge variant="outline">Doing: {counts.IN_PROGRESS}</Badge>
              <Badge variant="outline">Done: {counts.DONE}</Badge>
              <Badge variant="outline">Canceled: {counts.CANCELED}</Badge>
              {filteredCountLabel ? <Badge>{filteredCountLabel}</Badge> : null}
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="secondary" disabled={disableControls} onClick={() => void load("refresh")}>
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Label className="text-xs text-muted-foreground">Quick add</Label>
            <div className="mt-2 flex gap-2">
              <Input
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void onQuickAdd();
                }}
                placeholder="Type a task title and press Enter..."
                disabled={disableControls}
              />
              <Button type="button" disabled={disableControls} onClick={() => void onQuickAdd()}>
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

        <div className="mt-4 grid gap-3 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Label className="text-xs text-muted-foreground">Search</Label>
            <div className="mt-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks by title..."
                disabled={disableControls}
              />
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Status</Label>
              <button
                type="button"
                disabled={disableControls || (statusFilter === "ALL" && search.trim().length === 0)}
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
              <Chip label="All" isActive={statusFilter === "ALL"} disabled={disableControls} onClick={() => setStatusFilter("ALL")} />
              <Chip label="To do" isActive={statusFilter === "TODO"} disabled={disableControls} onClick={() => setStatusFilter("TODO")} />
              <Chip label="Doing" isActive={statusFilter === "IN_PROGRESS"} disabled={disableControls} onClick={() => setStatusFilter("IN_PROGRESS")} />
              <Chip label="Done" isActive={statusFilter === "DONE"} disabled={disableControls} onClick={() => setStatusFilter("DONE")} />
              <Chip label="Canceled" isActive={statusFilter === "CANCELED"} disabled={disableControls} onClick={() => setStatusFilter("CANCELED")} />
            </div>
          </div>
        </div>

        {error ? (
          <div className="mt-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="break-words">{error}</p>
              <Button type="button" variant="secondary" size="sm" disabled={isLoading || isRefreshing} onClick={() => void load("refresh")}>
                Try again
              </Button>
            </div>
          </div>
        ) : null}
      </header>

      <Tabs value={tab} onValueChange={(v) => setTab(v as "list" | "board")} className="space-y-4">
        <TabsList className="rounded-2xl border bg-card/40">
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="board">Board</TabsTrigger>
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
            <Card className="rounded-2xl p-6">
              <div className="space-y-2">
                <h2 className="text-base font-semibold">No matching tasks</h2>
                <p className="text-sm text-muted-foreground">
                  Try changing filters/search, or create a new task with Quick Add.
                </p>
                <div className="pt-2">
                  <Button type="button" variant="secondary" disabled={disableControls} onClick={() => { setStatusFilter("ALL"); setSearch(""); }}>
                    Reset filters
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredTasks.map((t) => (
                <Card key={t.id} className="rounded-2xl p-0">
                  <button type="button" onClick={() => openTask(t)} className="flex w-full items-start justify-between gap-4 p-4 text-left">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <p className={cn("text-sm", t.status === "CANCELED" && "text-muted-foreground line-through")}>
                          {t.title}
                        </p>
                        <StatusBadge status={t.status} />
                      </div>

                      {t.description ? (
                        <p className="line-clamp-2 text-xs text-muted-foreground">{t.description}</p>
                      ) : null}
                    </div>

                    <Badge variant="outline">Open</Badge>
                  </button>

                  <Separator />

                  <div className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button type="button" variant="secondary" size="sm" disabled={isMutating} onClick={() => void moveTask(t.id, "TODO")}>
                        To do
                      </Button>
                      <Button type="button" variant="secondary" size="sm" disabled={isMutating} onClick={() => void moveTask(t.id, "IN_PROGRESS")}>
                        Doing
                      </Button>
                      <Button type="button" variant="secondary" size="sm" disabled={isMutating} onClick={() => void moveTask(t.id, "DONE")}>
                        Done
                      </Button>
                      <Button type="button" variant="secondary" size="sm" disabled={isMutating} onClick={() => void moveTask(t.id, "CANCELED")}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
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
            <TasksBoard tasks={filteredTasks} onMove={moveTask} isMutating={isMutating} onOpen={openTask} />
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
            <SheetDescription>Edit details, status, and delete.</SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-5">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} disabled={isMutating} />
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
                <Button type="button" variant={editStatus === "TODO" ? "default" : "secondary"} disabled={isMutating} onClick={() => setEditStatus("TODO")}>
                  To do
                </Button>
                <Button type="button" variant={editStatus === "IN_PROGRESS" ? "default" : "secondary"} disabled={isMutating} onClick={() => setEditStatus("IN_PROGRESS")}>
                  Doing
                </Button>
                <Button type="button" variant={editStatus === "DONE" ? "default" : "secondary"} disabled={isMutating} onClick={() => setEditStatus("DONE")}>
                  Done
                </Button>
                <Button type="button" variant={editStatus === "CANCELED" ? "default" : "secondary"} disabled={isMutating} onClick={() => setEditStatus("CANCELED")}>
                  Canceled
                </Button>
              </div>
            </div>

            <Separator />

            <SheetFooter className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-2">
                <Button type="button" disabled={isMutating} onClick={() => void onSaveActive()}>
                  Save
                </Button>
                <SheetClose asChild>
                  <Button type="button" variant="secondary" disabled={isMutating}>
                    Close
                  </Button>
                </SheetClose>
              </div>

              <Button type="button" variant="destructive" disabled={isMutating} onClick={() => void onDeleteActive()}>
                Delete
              </Button>
            </SheetFooter>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}