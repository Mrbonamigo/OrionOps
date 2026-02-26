// apps/web/src/app/w/[workspaceId]/layout.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";

import { AuroraBackground } from "@/components/aurora-background";
import { cn } from "@/lib/utils";

import { CommandPalette } from "@/components/orion/command-palette";
import { toast } from "sonner";

// shadcn/ui
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";

// icons
import {
  ArrowRightLeft,
  Building2,
  CornerDownLeft,
  FolderPlus,
  Home,
  Keyboard,
  LayoutDashboard,
  ListPlus,
  Plus,
  Search,
  Shield,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";

type NavItem = {
  label: string;
  href: (workspaceId: string) => string;
  badge?: string;
  icon?: React.ReactNode;
};

const NAV: NavItem[] = [
  { label: "Dashboard", href: (w) => `/w/${w}`, icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Projects", href: (w) => `/w/${w}/projects`, icon: <Home className="h-4 w-4" /> },
  { label: "Members", href: (w) => `/w/${w}/members`, icon: <Users className="h-4 w-4" /> },
  { label: "Audit (Live)", href: (w) => `/w/${w}/audit`, badge: "New", icon: <Shield className="h-4 w-4" /> },
];

function Kbd({ children }: { children: React.ReactNode }) {
  return (
      <kbd className="inline-flex items-center rounded-md border border-muted/60 bg-muted/20 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
        {children}
      </kbd>
  );
}

function isTypingTarget(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;

  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if ((el as any).isContentEditable) return true;

  return false;
}

function isActivePath(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === "/") return pathname === "/";
  return pathname.startsWith(`${href}/`);
}

function isMacPlatform() {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
}

function SidebarLink({
                       href,
                       label,
                       active,
                       badge,
                       icon,
                     }: {
  href: string;
  label: string;
  active: boolean;
  badge?: string;
  icon?: React.ReactNode;
}) {
  return (
      <Link
          href={href}
          className={cn(
              "group relative flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm transition",
              "border border-transparent",
              active
                  ? "bg-blue-600/10 text-foreground border-blue-600/20 shadow-[0_0_0_1px_rgba(37,99,235,0.08)]"
                  : "text-muted-foreground hover:bg-blue-600/8 hover:text-foreground hover:border-blue-600/15",
          )}
      >
      <span className="flex min-w-0 items-center gap-2">
        <span className={cn("text-muted-foreground", active && "text-foreground")}>
          {icon ?? null}
        </span>
        <span className="min-w-0 truncate">{label}</span>
      </span>

        {badge ? (
            <Badge
                variant="outline"
                className={cn(
                    "shrink-0",
                    active ? "border-blue-600/30 text-foreground" : "text-muted-foreground",
                )}
            >
              {badge}
            </Badge>
        ) : null}

        <span
            className={cn(
                "pointer-events-none absolute inset-x-3 -bottom-[1px] h-px opacity-0 transition",
                active ? "opacity-100 bg-gradient-to-r from-blue-600/0 via-blue-600/30 to-blue-600/0" : "",
            )}
        />
      </Link>
  );
}

function Breadcrumbs({ workspaceId }: { workspaceId: string }) {
  const pathname = usePathname();

  const parts = pathname
      .replace(`/w/${workspaceId}`, "")
      .split("/")
      .filter(Boolean);

  return (
      <div className="flex items-center gap-2 text-sm">
        <Link
            href={`/w/${workspaceId}`}
            className="text-muted-foreground hover:text-foreground"
        >
          Workspace
        </Link>
        <span className="text-muted-foreground/50">/</span>
        {parts.length === 0 ? (
            <span className="text-foreground">Dashboard</span>
        ) : (
            <div className="flex items-center gap-2 min-w-0">
              {parts.map((p, idx) => {
                const isLast = idx === parts.length - 1;
                const label = decodeURIComponent(p);
                return (
                    <span
                        key={`${p}-${idx}`}
                        className={cn(
                            "min-w-0 truncate",
                            isLast ? "text-foreground" : "text-muted-foreground",
                        )}
                    >
                {label}
                      {!isLast ? (
                          <span className="mx-2 text-muted-foreground/50">/</span>
                      ) : null}
              </span>
                );
              })}
            </div>
        )}
      </div>
  );
}

/**
 * Recent Entities (stored locally).
 * We keep this tiny and resilient: if API isn't ready yet, you still get "real" recents.
 */
type RecentEntity =
    | {
  kind: "workspace";
  id: string;
  title?: string;
  href: string;
  ts: number;
}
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
    return parsed
        .filter((x) => typeof x === "object" && x)
        .slice(0, MAX_RECENT_ENTITIES) as RecentEntity[];
  } catch {
    return [];
  }
}

function safeWriteRecentEntities(items: RecentEntity[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECENTS_ENTITIES_KEY, JSON.stringify(items.slice(0, MAX_RECENT_ENTITIES)));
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

function RecentEntitiesPanel({
                               workspaceId,
                               onNavigate,
                             }: {
  workspaceId: string;
  onNavigate: (href: string) => void;
}) {
  const [items, setItems] = React.useState<RecentEntity[]>([]);

  React.useEffect(() => {
    setItems(safeReadRecentEntities());
  }, []);

  React.useEffect(() => {
    const onStorage = () => setItems(safeReadRecentEntities());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const filtered = items.filter((x) => {
    // show all workspaces + entities within current workspace
    if (x.kind === "workspace") return true;
    return (x as any).workspaceId === workspaceId;
  });

  if (filtered.length === 0) {
    return (
        <div className="mt-5 rounded-2xl border border-muted/60 bg-muted/10 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-4 w-4" />
            Recent entities
          </div>
          <p className="mt-2 text-xs text-muted-foreground/70">
            Open a project or task and it’ll appear here.
          </p>
        </div>
    );
  }

  return (
      <div className="mt-5 rounded-2xl border border-muted/60 bg-card/40 p-3">
        <div className="flex items-center justify-between px-1 pb-2">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-4 w-4" />
            Recent entities
          </div>
          <Badge variant="outline" className="text-[10px]">
            Local
          </Badge>
        </div>

        <div className="space-y-1.5">
          {filtered.slice(0, 6).map((x) => {
            const icon =
                x.kind === "workspace" ? (
                    <Building2 className="h-4 w-4" />
                ) : x.kind === "project" ? (
                    <Home className="h-4 w-4" />
                ) : (
                    <ListPlus className="h-4 w-4" />
                );

            const label =
                x.title?.trim() ||
                (x.kind === "workspace"
                    ? `Workspace ${x.id}`
                    : x.kind === "project"
                        ? `Project ${x.id}`
                        : `Task ${x.id}`);

            return (
                <button
                    key={`${x.kind}:${x.id}:${x.href}`}
                    type="button"
                    onClick={() => onNavigate(x.href)}
                    className={cn(
                        "w-full text-left rounded-xl px-3 py-2 transition",
                        "border border-transparent",
                        "hover:bg-blue-600/6 hover:border-blue-600/15",
                    )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-muted-foreground">{icon}</span>
                      <div className="min-w-0">
                        <div className="text-sm truncate">{label}</div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                          {x.href}
                        </div>
                      </div>
                    </div>
                    <CornerDownLeft className="h-4 w-4 text-muted-foreground/60" />
                  </div>
                </button>
            );
          })}
        </div>
      </div>
  );
}

type WorkspaceLite = { id: string; name?: string | null };
type WorkspacesResponse = { items?: WorkspaceLite[]; workspaces?: WorkspaceLite[] };

async function fetchWorkspaces(): Promise<WorkspaceLite[]> {
  // If your API uses another route, change here.
  const res = await fetch("/api/workspaces", { method: "GET", cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as WorkspacesResponse;
  return data.items ?? data.workspaces ?? [];
}

type ProjectLite = { id: string; name: string; description?: string | null };
type ProjectsResponse = { items?: ProjectLite[]; projects?: ProjectLite[] };

async function fetchProjects(workspaceId: string): Promise<ProjectLite[]> {
  // If your API uses another route, change here.
  const res = await fetch(`/api/w/${workspaceId}/projects`, { method: "GET", cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as ProjectsResponse;
  return data.items ?? data.projects ?? [];
}

async function apiCreateProject(workspaceId: string, name: string): Promise<{ id: string; name: string }> {
  const res = await fetch(`/api/w/${workspaceId}/projects`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to create project (${res.status}): ${text || "Unknown error"}`);
  }
  const data = (await res.json()) as { item?: { id: string; name: string } };
  if (!data.item?.id) throw new Error("Create project returned no item");
  return data.item;
}

async function apiCreateTask(
    workspaceId: string,
    projectId: string,
    title: string,
): Promise<{ id: string; title: string }> {
  const res = await fetch(`/api/w/${workspaceId}/projects/${projectId}/tasks`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to create task (${res.status}): ${text || "Unknown error"}`);
  }
  const data = (await res.json()) as { item?: { id: string; title?: string } };
  if (!data.item?.id) throw new Error("Create task returned no item");
  return { id: data.item.id, title: data.item.title ?? title };
}

function WorkspaceSwitcherDialog({
                                   open,
                                   onOpenChange,
                                   currentWorkspaceId,
                                   onSwitch,
                                 }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentWorkspaceId: string;
  onSwitch: (workspaceId: string) => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [items, setItems] = React.useState<WorkspaceLite[]>([]);
  const [manualId, setManualId] = React.useState("");

  React.useEffect(() => {
    if (!open) return;

    setManualId("");
    setLoading(true);

    void (async () => {
      try {
        const w = await fetchWorkspaces();
        setItems(w);
      } finally {
        setLoading(false);
      }
    })();
  }, [open]);

  const recents = React.useMemo(() => safeReadRecentEntities().filter((x) => x.kind === "workspace") as RecentEntity[], [open]);

  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="rounded-2xl border border-muted/60 bg-background/80 backdrop-blur">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
              Workspace Switcher
            </DialogTitle>
            <DialogDescription>
              Switch workspaces without losing your flow.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Card className="rounded-2xl border-muted/60 bg-muted/10 p-4">
              <div className="text-xs text-muted-foreground">Current</div>
              <div className="mt-1 font-mono text-sm">{currentWorkspaceId}</div>
            </Card>

            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Quick switch</div>

              {loading ? (
                  <div className="rounded-2xl border border-muted/60 bg-muted/10 p-4 text-sm text-muted-foreground">
                    Loading workspaces…
                  </div>
              ) : items.length > 0 ? (
                  <div className="rounded-2xl border border-muted/60 bg-muted/10 p-2">
                    {items.slice(0, 8).map((w) => (
                        <button
                            key={w.id}
                            type="button"
                            onClick={() => onSwitch(w.id)}
                            className={cn(
                                "w-full text-left rounded-xl px-3 py-2 transition",
                                "border border-transparent hover:bg-blue-600/6 hover:border-blue-600/15",
                                w.id === currentWorkspaceId && "bg-blue-600/10 border-blue-600/20",
                            )}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm truncate">{w.name ?? `Workspace ${w.id}`}</div>
                              <div className="mt-0.5 text-[11px] text-muted-foreground truncate">{w.id}</div>
                            </div>
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </button>
                    ))}
                  </div>
              ) : recents.length > 0 ? (
                  <div className="rounded-2xl border border-muted/60 bg-muted/10 p-2">
                    {(recents as RecentEntity[]).slice(0, 8).map((w) => (
                        <button
                            key={w.id}
                            type="button"
                            onClick={() => onSwitch(w.id)}
                            className="w-full text-left rounded-xl px-3 py-2 transition border border-transparent hover:bg-blue-600/6 hover:border-blue-600/15"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm truncate">{w.title ?? `Workspace ${w.id}`}</div>
                              <div className="mt-0.5 text-[11px] text-muted-foreground truncate">{w.id}</div>
                            </div>
                            <Badge variant="outline" className="text-[10px]">Recent</Badge>
                          </div>
                        </button>
                    ))}
                  </div>
              ) : (
                  <div className="rounded-2xl border border-muted/60 bg-muted/10 p-4 text-sm text-muted-foreground">
                    No workspace list yet. Use manual switch below.
                  </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Manual switch</div>
              <div className="flex gap-2">
                <Input
                    value={manualId}
                    onChange={(e) => setManualId(e.target.value)}
                    placeholder="Paste a workspaceId…"
                    className="h-10"
                />
                <Button
                    type="button"
                    onClick={() => {
                      const id = manualId.trim();
                      if (!id) return;
                      onSwitch(id);
                    }}
                    className="gap-2"
                >
                  Switch <ArrowRightLeft className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Tip: you can also store workspaces by opening them once.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
  );
}

function QuickCreateDialog({
                             open,
                             onOpenChange,
                             workspaceId,
                             currentProjectId,
                             onCreated,
                           }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  workspaceId: string;
  currentProjectId: string | null;
  onCreated: (href: string) => void;
}) {
  const [tab, setTab] = React.useState<"project" | "task">("task");
  const [loadingProjects, setLoadingProjects] = React.useState(false);
  const [projects, setProjects] = React.useState<ProjectLite[]>([]);

  const [projectName, setProjectName] = React.useState("");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskProjectId, setTaskProjectId] = React.useState<string>(currentProjectId ?? "");

  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;

    setSubmitting(false);
    setProjectName("");
    setTaskTitle("");
    setTaskProjectId(currentProjectId ?? "");
    setTab(currentProjectId ? "task" : "project");

    setLoadingProjects(true);
    void (async () => {
      try {
        const items = await fetchProjects(workspaceId);
        setProjects(items);
      } finally {
        setLoadingProjects(false);
      }
    })();
  }, [open, workspaceId, currentProjectId]);

  const canCreateProject = projectName.trim().length >= 2;
  const canCreateTask = taskTitle.trim().length >= 2 && taskProjectId.trim().length > 0;

  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="rounded-2xl border border-muted/60 bg-background/80 backdrop-blur">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-muted-foreground" />
              Quick Create
            </DialogTitle>
            <DialogDescription>
              Create projects or tasks without leaving the page.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="space-y-4">
            <TabsList className="rounded-2xl border bg-card/40">
              <TabsTrigger value="task" className="gap-2">
                Task <Badge variant="outline" className="text-[10px]">Fast</Badge>
              </TabsTrigger>
              <TabsTrigger value="project" className="gap-2">
                Project
              </TabsTrigger>
            </TabsList>

            <TabsContent value="task" className="space-y-4">
              <Card className="rounded-2xl border-muted/60 bg-muted/10 p-4">
                <div className="text-xs text-muted-foreground">Project</div>

                {loadingProjects ? (
                    <div className="mt-2 text-sm text-muted-foreground">Loading projects…</div>
                ) : projects.length > 0 ? (
                    <div className="mt-2">
                      <select
                          value={taskProjectId}
                          onChange={(e) => setTaskProjectId(e.target.value)}
                          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                          disabled={submitting}
                      >
                        <option value="" disabled>
                          Select a project…
                        </option>
                        {projects.slice(0, 50).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                        ))}
                      </select>
                    </div>
                ) : (
                    <div className="mt-2 space-y-2">
                      <p className="text-sm text-muted-foreground">
                        No project list available (yet). Paste a projectId manually:
                      </p>
                      <Input
                          value={taskProjectId}
                          onChange={(e) => setTaskProjectId(e.target.value)}
                          placeholder="projectId…"
                          className="h-10"
                          disabled={submitting}
                      />
                    </div>
                )}
              </Card>

              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Title</div>
                <Input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder='e.g. "Implement audit log export"'
                    className="h-10"
                    disabled={submitting}
                />
                <p className="text-xs text-muted-foreground">
                  Pro tip: created task will open with the drawer automatically.
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={submitting}>
                  Close
                </Button>

                <Button
                    type="button"
                    className="gap-2"
                    disabled={!canCreateTask || submitting}
                    onClick={() => {
                      void (async () => {
                        try {
                          setSubmitting(true);
                          const title = taskTitle.trim();
                          const pid = taskProjectId.trim();

                          const created = await apiCreateTask(workspaceId, pid, title);

                          toast.success("Task created", { description: title });

                          // Store recents
                          pushRecentEntity({
                            kind: "task",
                            id: created.id,
                            title,
                            workspaceId,
                            projectId: pid,
                            href: `/w/${workspaceId}/projects/${pid}?taskId=${created.id}`,
                            ts: Date.now(),
                          });

                          onOpenChange(false);
                          onCreated(`/w/${workspaceId}/projects/${pid}?taskId=${created.id}`);
                        } catch (e) {
                          const msg = e instanceof Error ? e.message : "Unknown error";
                          toast.error("Failed to create task", { description: msg });
                        } finally {
                          setSubmitting(false);
                        }
                      })();
                    }}
                >
                  <Wand2 className="h-4 w-4" />
                  Create Task
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="project" className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Project name</div>
                <Input
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder='e.g. "Platform Ops"'
                    className="h-10"
                    disabled={submitting}
                />
                <p className="text-xs text-muted-foreground">
                  After creation, we’ll navigate to the project tasks page.
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={submitting}>
                  Close
                </Button>

                <Button
                    type="button"
                    className="gap-2"
                    disabled={!canCreateProject || submitting}
                    onClick={() => {
                      void (async () => {
                        try {
                          setSubmitting(true);
                          const name = projectName.trim();
                          const created = await apiCreateProject(workspaceId, name);

                          toast.success("Project created", { description: name });

                          pushRecentEntity({
                            kind: "project",
                            id: created.id,
                            title: name,
                            workspaceId,
                            href: `/w/${workspaceId}/projects/${created.id}`,
                            ts: Date.now(),
                          });

                          onOpenChange(false);
                          onCreated(`/w/${workspaceId}/projects/${created.id}`);
                        } catch (e) {
                          const msg = e instanceof Error ? e.message : "Unknown error";
                          toast.error("Failed to create project", { description: msg });
                        } finally {
                          setSubmitting(false);
                        }
                      })();
                    }}
                >
                  <FolderPlus className="h-4 w-4" />
                  Create Project
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
  );
}

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const params = useParams<{ workspaceId: string }>();
  const workspaceIdRaw = params?.workspaceId;
  const workspaceId = Array.isArray(workspaceIdRaw) ? workspaceIdRaw[0] : workspaceIdRaw;

  const pathname = usePathname();

  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const typing = isTypingTarget(e.target);

      // Ctrl/⌘ + K (do not trigger while typing)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if (typing) return;
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }

      // "/" quick open (only when not typing and no modifiers)
      if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    setPaletteOpen(false);
  }, [pathname]);

  const currentProjectId = React.useMemo(() => {
    if (!workspaceId) return null;
    const re = new RegExp(`^/w/${workspaceId}/projects/([^/]+)(?:/|$)`);
    const m = pathname.match(re);
    if (!m) return null;
    try {
      return decodeURIComponent(m[1]);
    } catch {
      return m[1];
    }
  }, [pathname, workspaceId]);

  React.useEffect(() => {
    if (!workspaceId) return;
    // store workspace as a real recent entity
    pushRecentEntity({
      kind: "workspace",
      id: workspaceId,
      title: `Workspace ${workspaceId}`,
      href: `/w/${workspaceId}`,
      ts: Date.now(),
    });
  }, [workspaceId]);

  if (!workspaceId) return null;

  return (
      <div className="relative min-h-screen">
        <AuroraBackground />

        <WorkspaceSwitcherDialog
            open={switcherOpen}
            onOpenChange={setSwitcherOpen}
            currentWorkspaceId={workspaceId}
            onSwitch={(id) => {
              pushRecentEntity({
                kind: "workspace",
                id,
                title: `Workspace ${id}`,
                href: `/w/${id}`,
                ts: Date.now(),
              });

              setSwitcherOpen(false);
              router.push(`/w/${id}`);
            }}
        />

        <QuickCreateDialog
            open={quickCreateOpen}
            onOpenChange={setQuickCreateOpen}
            workspaceId={workspaceId}
            currentProjectId={currentProjectId}
            onCreated={(href) => router.push(href)}
        />

        <CommandPalette
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            workspaceId={workspaceId}
            onOpenWorkspaceSwitcher={() => setSwitcherOpen(true)}
            onOpenQuickCreate={() => setQuickCreateOpen(true)}
        />

        <div className="mx-auto max-w-7xl px-4 py-6">
          {/* Topbar */}
          <div className="sticky top-4 z-20 mb-6">
            <div className="rounded-2xl border border-muted/60 bg-card/65 backdrop-blur p-3 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Breadcrumbs workspaceId={workspaceId} />
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="hidden sm:inline">Workspace:</span>
                    <span className="font-mono text-[11px] rounded-md border border-muted/60 bg-muted/20 px-2 py-0.5">
                    {workspaceId}
                  </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                      type="button"
                      variant="secondary"
                      className="gap-2"
                      onClick={() => setPaletteOpen(true)}
                  >
                    <Search className="h-4 w-4" />
                    <span className="hidden sm:inline">Search</span>
                    <span className="hidden sm:inline-flex items-center gap-1">
                    <Kbd>{isMacPlatform() ? "⌘" : "Ctrl"}</Kbd>
                    <Kbd>K</Kbd>
                  </span>
                  </Button>

                  <Separator orientation="vertical" className="hidden sm:block h-7" />

                  <Button
                      type="button"
                      variant="outline"
                      className="hidden sm:inline-flex gap-2"
                      onClick={() => setQuickCreateOpen(true)}
                  >
                    <Plus className="h-4 w-4" />
                    Quick Create
                  </Button>

                  <Button
                      type="button"
                      variant="outline"
                      className="hidden sm:inline-flex gap-2"
                      onClick={() => setSwitcherOpen(true)}
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                    Switch
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
            {/* Sidebar */}
            <aside className="h-fit rounded-2xl border border-muted/60 bg-card/65 backdrop-blur p-4">
              <div className="mb-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold tracking-tight">
                  <span className="bg-gradient-to-r from-blue-700 via-sky-600 to-indigo-600 bg-clip-text text-transparent">
                    OrionOps
                  </span>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    Alpha
                  </Badge>
                </div>

                <div className="mt-2 text-xs text-muted-foreground">
                  You are in{" "}
                  <span className="font-medium text-foreground">Workspace</span>
                </div>

                <div className="mt-3 flex flex-col gap-2">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-muted/60 bg-muted/15 px-3 py-2">
                    <div className="h-2 w-2 rounded-full bg-emerald-500/80" />
                    <span className="text-xs text-muted-foreground">Active</span>
                    <span className="font-mono text-[11px] text-foreground">
                    {workspaceId}
                  </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                        type="button"
                        variant="secondary"
                        className="justify-start gap-2"
                        onClick={() => setQuickCreateOpen(true)}
                    >
                      <Plus className="h-4 w-4" />
                      Create
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="justify-start gap-2"
                        onClick={() => setSwitcherOpen(true)}
                    >
                      <ArrowRightLeft className="h-4 w-4" />
                      Switch
                    </Button>
                  </div>
                </div>
              </div>

              <nav className="space-y-1.5">
                {NAV.map((item) => {
                  const href = item.href(workspaceId);
                  const active = isActivePath(pathname, href);

                  return (
                      <SidebarLink
                          key={item.label}
                          href={href}
                          label={item.label}
                          active={active}
                          badge={item.badge}
                          icon={item.icon}
                      />
                  );
                })}
              </nav>

              <RecentEntitiesPanel
                  workspaceId={workspaceId}
                  onNavigate={(href) => router.push(href)}
              />

              <div className="mt-5 border-t border-muted/60 pt-4 space-y-2">
                <Button
                    type="button"
                    variant="ghost"
                    className="w-full justify-start text-muted-foreground hover:text-foreground gap-2"
                    onClick={() => setPaletteOpen(true)}
                >
                  <Keyboard className="h-4 w-4" />
                  Command Palette
                </Button>

                <Button
                    asChild
                    variant="ghost"
                    className="w-full justify-start text-muted-foreground hover:text-foreground"
                >
                  <Link href="/">← Back to marketing</Link>
                </Button>
              </div>
            </aside>

            {/* Content */}
            <main className="min-w-0">{children}</main>
          </div>
        </div>
      </div>
  );
}