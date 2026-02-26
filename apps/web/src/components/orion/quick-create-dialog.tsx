// apps/web/src/components/orion/quick-create-dialog.tsx
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Wand2, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { pushRecentEntity } from "@/lib/recent-entities";
import { cn } from "@/lib/utils";

// shadcn/ui
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

type ApiProject = { id: string; name: string; description?: string | null };

type ProjectsResponse =
  | { items: ApiProject[] }
  | { projects: ApiProject[] }
  | ApiProject[];

function normalizeProjects(data: unknown): ApiProject[] {
  if (Array.isArray(data)) return data as ApiProject[];
  if (data && typeof data === "object") {
    const d = data as any;
    return (d.items ?? d.projects ?? []) as ApiProject[];
  }
  return [];
}

async function fetchProjects(workspaceId: string): Promise<ApiProject[]> {
  const res = await fetch(`/api/w/${workspaceId}/projects`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to load projects (${res.status}): ${text || "Unknown error"}`,
    );
  }
  const data = (await res.json()) as ProjectsResponse;
  return normalizeProjects(data);
}

async function apiCreateProject(
  workspaceId: string,
  payload: { name: string; description?: string },
) {
  const res = await fetch(`/api/w/${workspaceId}/projects`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to create project (${res.status}): ${text || "Unknown error"}`,
    );
  }

  const data = (await res.json()) as any;
  return (data.item ?? data.project ?? data) as ApiProject;
}

async function apiCreateTask(
  workspaceId: string,
  projectId: string,
  title: string,
) {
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

  const data = (await res.json()) as any;
  return (data.item ?? data.task ?? data) as { id: string; title?: string };
}

export function QuickCreateDialog({
  open,
  onOpenChange,
  workspaceId,
  defaultTab = "task",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  workspaceId: string;
  defaultTab?: "project" | "task";
}) {
  const router = useRouter();

  const [tab, setTab] = React.useState<"project" | "task">(defaultTab);

  const [projects, setProjects] = React.useState<ApiProject[]>([]);
  const [projectsLoading, setProjectsLoading] = React.useState(false);

  const [projectName, setProjectName] = React.useState("");
  const [projectDescription, setProjectDescription] = React.useState("");

  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskProjectId, setTaskProjectId] = React.useState<string>("");

  const [mutating, setMutating] = React.useState(false);

  const loadProjects = React.useCallback(async () => {
    try {
      setProjectsLoading(true);
      const list = await fetchProjects(workspaceId);
      setProjects(list);
      if (!taskProjectId && list[0]?.id) setTaskProjectId(list[0].id);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast.error("Failed to load projects", { description: msg });
      setProjects([]);
    } finally {
      setProjectsLoading(false);
    }
  }, [taskProjectId, workspaceId]);

  React.useEffect(() => {
    if (!open) return;
    // refresh projects whenever dialog opens (feels “live”)
    void loadProjects();
  }, [loadProjects, open]);

  React.useEffect(() => {
    if (open) setTab(defaultTab);
  }, [defaultTab, open]);

  async function onCreateProject() {
    const name = projectName.trim();
    if (name.length < 2) {
      toast.error("Invalid project name", {
        description: "Use at least 2 characters.",
      });
      return;
    }

    try {
      setMutating(true);
      const created = await apiCreateProject(workspaceId, {
        name,
        description: projectDescription.trim() || undefined,
      });

      toast.success("Project created", { description: created.name });

      pushRecentEntity({
        type: "project",
        workspaceId,
        id: created.id,
        label: created.name,
        href: `/w/${workspaceId}/projects/${created.id}`,
      });

      onOpenChange(false);
      setProjectName("");
      setProjectDescription("");

      router.push(`/w/${workspaceId}/projects/${created.id}`);
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast.error("Failed to create project", { description: msg });
    } finally {
      setMutating(false);
    }
  }

  async function onCreateTask() {
    const title = taskTitle.trim();
    if (title.length < 2) {
      toast.error("Invalid task title", {
        description: "Use at least 2 characters.",
      });
      return;
    }
    if (!taskProjectId) {
      toast.error("Select a project first");
      return;
    }

    try {
      setMutating(true);
      const created = await apiCreateTask(workspaceId, taskProjectId, title);

      toast.success("Task created", { description: title });

      const href = `/w/${workspaceId}/projects/${taskProjectId}?taskId=${created.id}`;

      pushRecentEntity({
        type: "task",
        workspaceId,
        id: created.id,
        label: title,
        href,
      });

      onOpenChange(false);
      setTaskTitle("");

      router.push(href);
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast.error("Failed to create task", { description: msg });
    } finally {
      setMutating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("rounded-2xl p-0 overflow-hidden")}>
        <DialogHeader className="px-5 pt-5 pb-3">
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-muted-foreground" />
            Quick Create
          </DialogTitle>
        </DialogHeader>

        <div className="px-5 pb-5">
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as any)}
            className="space-y-4"
          >
            <TabsList className="rounded-2xl border bg-card/40">
              <TabsTrigger value="task" className="gap-2">
                <Wand2 className="h-4 w-4" />
                Task
              </TabsTrigger>
              <TabsTrigger value="project" className="gap-2">
                <Plus className="h-4 w-4" />
                Project
              </TabsTrigger>
            </TabsList>

            <TabsContent value="task" className="space-y-4">
              <div className="space-y-2">
                <Label>Project</Label>

                <div className="rounded-xl border border-muted/60 bg-background/60 px-3 py-2">
                  {projectsLoading ? (
                    <div className="text-sm text-muted-foreground inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading projects…
                    </div>
                  ) : projects.length === 0 ? (
                    <div className="text-sm text-muted-foreground">
                      No projects found. Create a project first.
                    </div>
                  ) : (
                    <select
                      value={taskProjectId}
                      onChange={(e) => setTaskProjectId(e.target.value)}
                      disabled={mutating}
                      className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Task title</Label>
                <Input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder='e.g. "Implement API key scopes in middleware"'
                  disabled={mutating}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void onCreateTask();
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  Pro tip: create tasks from your brain before it leaks out of
                  your ears.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => onOpenChange(false)}
                  disabled={mutating}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => void onCreateTask()}
                  disabled={mutating || !taskProjectId}
                >
                  {mutating ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating…
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      Create task <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="project" className="space-y-4">
              <div className="space-y-2">
                <Label>Project name</Label>
                <Input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Mission Control"
                  disabled={mutating}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void onCreateProject();
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Input
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Short description…"
                  disabled={mutating}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => onOpenChange(false)}
                  disabled={mutating}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => void onCreateProject()}
                  disabled={mutating}
                >
                  {mutating ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating…
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      Create project <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
