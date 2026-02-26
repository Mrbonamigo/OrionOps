// apps/web/src/components/orion/command-palette.tsx
"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  CornerDownLeft,
  FileText,
  LayoutDashboard,
  Search,
  Shield,
  Users,
  Wand2,
  Plus,
  Sparkles,
  Settings,
  KeyRound,
  ArrowRightLeft,
  FolderPlus,
  ListPlus,
  Building2,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

// shadcn/ui
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

type CommandGroupId =
  | "recentEntities"
  | "recent"
  | "navigation"
  | "create"
  | "utilities";

type CommandItem = {
  id: string;
  group: CommandGroupId;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  keywords?: string[];
  badge?: string;
  href?: string;
  action?: () => void | Promise<void>;
  ephemeral?: boolean; // do not store in recents
};

type CommandRow =
  | { kind: "group"; id: CommandGroupId; label: string }
  | { kind: "item"; item: CommandItem };

const RECENTS_KEY = "orionops.commandPalette.recents.v1";
const MAX_RECENTS = 6;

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

function kbdLabel() {
  if (typeof navigator === "undefined") return "Ctrl K";
  const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
  return isMac ? "⌘ K" : "Ctrl K";
}

function normalize(s: string) {
  return s.trim().toLowerCase();
}

function scoreItem(query: string, item: CommandItem) {
  const q = normalize(query);
  if (!q) return 1;

  const label = item.label.toLowerCase();
  const desc = (item.description ?? "").toLowerCase();
  const keywords = (item.keywords ?? []).join(" ").toLowerCase();
  const hay = `${label} ${keywords} ${desc}`;

  if (label.startsWith(q)) return 120;
  if (label.includes(q)) return 60;
  if (keywords.includes(q)) return 35;
  if (desc.includes(q)) return 15;
  if (hay.includes(q)) return 8;
  return 0;
}

function safeReadRecents(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => typeof x === "string") as string[];
  } catch {
    return [];
  }
}

function safeWriteRecents(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECENTS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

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

function groupLabel(group: CommandGroupId) {
  switch (group) {
    case "recentEntities":
      return "Recent entities";
    case "recent":
      return "Recent";
    case "navigation":
      return "Navigation";
    case "create":
      return "Create";
    case "utilities":
      return "Utilities";
  }
}

function groupBadge(group: CommandGroupId) {
  switch (group) {
    case "recentEntities":
      return "Real";
    case "recent":
      return "Local";
    case "navigation":
      return "Pages";
    case "create":
      return "Quick";
    case "utilities":
      return "Tools";
  }
}

async function apiCreateTask(
  workspaceId: string,
  projectId: string,
  title: string,
): Promise<{ id: string }> {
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

  const data = (await res.json()) as { item?: { id: string } };
  if (!data.item?.id) throw new Error("Create task returned no item");
  return { id: data.item.id };
}

export function CommandPalette({
  open,
  onOpenChange,
  workspaceId,
  onOpenWorkspaceSwitcher,
  onOpenQuickCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  onOpenWorkspaceSwitcher?: () => void;
  onOpenQuickCreate?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [recentIds, setRecentIds] = React.useState<string[]>([]);

  React.useEffect(() => {
    setRecentIds(safeReadRecents());
  }, []);

  const projectId = React.useMemo(() => {
    const re = new RegExp(`^/w/${workspaceId}/projects/([^/]+)(?:/|$)`);
    const m = pathname.match(re);
    if (!m) return null;
    try {
      return decodeURIComponent(m[1]);
    } catch {
      return m[1];
    }
  }, [pathname, workspaceId]);

  const recentEntitiesItems = React.useMemo<CommandItem[]>(() => {
    const entities = safeReadRecentEntities();

    const scoped = entities
      .filter((e) => {
        if (e.kind === "workspace") return true;
        return (e as any).workspaceId === workspaceId;
      })
      .slice(0, 6);

    return scoped.map((e) => {
      const icon =
        e.kind === "workspace" ? (
          <Building2 className="h-4 w-4" />
        ) : e.kind === "project" ? (
          <FileText className="h-4 w-4" />
        ) : (
          <ListPlus className="h-4 w-4" />
        );

      const label =
        e.title?.trim() ||
        (e.kind === "workspace"
          ? `Workspace ${e.id}`
          : e.kind === "project"
            ? `Project ${e.id}`
            : `Task ${e.id}`);

      return {
        id: `entity:${e.kind}:${e.id}:${e.href}`,
        group: "recentEntities",
        label,
        description: e.href,
        icon,
        keywords: [e.kind, e.id, e.href],
        badge:
          e.kind === "task"
            ? "Task"
            : e.kind === "project"
              ? "Project"
              : "Workspace",
        href: e.href,
        ephemeral: true,
      } satisfies CommandItem;
    });
  }, [workspaceId, open]);

  const baseItems = React.useMemo<CommandItem[]>(() => {
    const w = workspaceId;

    return [
      // Navigation
      {
        id: "nav-dashboard",
        group: "navigation",
        label: "Go to Dashboard",
        description: "Workspace overview and quick actions",
        icon: <LayoutDashboard className="h-4 w-4" />,
        keywords: ["dashboard", "home", "overview"],
        href: `/w/${w}`,
      },
      {
        id: "nav-projects",
        group: "navigation",
        label: "Go to Projects",
        description: "Browse projects and manage tasks",
        icon: <FileText className="h-4 w-4" />,
        keywords: ["projects", "list", "tasks"],
        href: `/w/${w}/projects`,
      },
      {
        id: "nav-members",
        group: "navigation",
        label: "Go to Members",
        description: "Invite and manage workspace members",
        icon: <Users className="h-4 w-4" />,
        keywords: ["members", "team", "invites", "users"],
        href: `/w/${w}/members`,
      },
      {
        id: "nav-audit",
        group: "navigation",
        label: "Go to Audit (Live)",
        description: "Enterprise-grade event trail (live)",
        icon: <Shield className="h-4 w-4" />,
        keywords: ["audit", "events", "logs", "security"],
        badge: "Live",
        href: `/w/${w}/audit`,
      },

      // Create
      {
        id: "create-quick",
        group: "create",
        label: "Quick Create…",
        description: "Create a project or task without leaving the page",
        icon: <Plus className="h-4 w-4" />,
        keywords: ["create", "quick", "project", "task"],
        action: () => onOpenQuickCreate?.(),
        ephemeral: true,
      },
      {
        id: "create-project",
        group: "create",
        label: "New Project",
        description: "Create a project (opens Projects page)",
        icon: <FolderPlus className="h-4 w-4" />,
        keywords: ["new", "create", "project"],
        action: () => router.push(`/w/${w}/projects`),
      },
      {
        id: "create-task",
        group: "create",
        label: "New Task",
        description: projectId
          ? "Create a task in the current project (type to create)"
          : "Jump to projects to create tasks",
        icon: <Wand2 className="h-4 w-4" />,
        keywords: ["new", "create", "task", "todo"],
        action: () =>
          projectId ? onOpenQuickCreate?.() : router.push(`/w/${w}/projects`),
      },

      // Utilities
      {
        id: "util-switch-workspace",
        group: "utilities",
        label: "Switch workspace…",
        description: "Open the workspace switcher",
        icon: <ArrowRightLeft className="h-4 w-4" />,
        keywords: ["workspace", "switch", "tenant"],
        action: () => onOpenWorkspaceSwitcher?.(),
        ephemeral: true,
      },
      {
        id: "util-settings",
        group: "utilities",
        label: "Open Settings",
        description: "Workspace settings and preferences",
        icon: <Settings className="h-4 w-4" />,
        keywords: ["settings", "preferences", "config"],
        action: () => router.push(`/w/${w}`),
      },
      {
        id: "util-api-keys",
        group: "utilities",
        label: "API Keys",
        description: "Manage integration keys (coming soon)",
        icon: <KeyRound className="h-4 w-4" />,
        keywords: ["api", "keys", "integrations", "tokens"],
        badge: "Soon",
        action: () => router.push(`/w/${w}`),
      },
      {
        id: "util-surprise",
        group: "utilities",
        label: "Random: Boost UI Vibes",
        description: "A tiny reminder: good UI is a feature",
        icon: <Sparkles className="h-4 w-4" />,
        keywords: ["fun", "vibes", "ui"],
        action: () => {},
        ephemeral: true,
      },
    ];
  }, [
    onOpenQuickCreate,
    onOpenWorkspaceSwitcher,
    projectId,
    router,
    workspaceId,
  ]);

  const itemsById = React.useMemo(() => {
    const map = new Map<string, CommandItem>();
    for (const it of baseItems) map.set(it.id, it);
    return map;
  }, [baseItems]);

  const recentItems = React.useMemo<CommandItem[]>(() => {
    const resolved = recentIds
      .map((id) => itemsById.get(id))
      .filter(Boolean) as CommandItem[];

    return resolved.map((it) => ({ ...it, group: "recent" as const }));
  }, [itemsById, recentIds]);

  const contextualCreateItems = React.useMemo<CommandItem[]>(() => {
    const q = query.trim();
    if (!projectId) return [];
    if (q.length < 2) return [];

    const safeQ = q.length > 80 ? `${q.slice(0, 77)}…` : q;

    return [
      {
        id: `ctx-create-task:${projectId}:${normalize(q)}`,
        group: "create",
        label: `Create Task: "${safeQ}"`,
        description: "Creates a TODO task in this project and opens details",
        icon: <Plus className="h-4 w-4" />,
        keywords: ["create", "task", "new", "todo", "project"],
        badge: "Project",
        ephemeral: true,
        action: async () => {
          try {
            const created = await apiCreateTask(workspaceId, projectId, q);
            toast.success("Task created", { description: safeQ });
            router.push(
              `/w/${workspaceId}/projects/${projectId}?taskId=${created.id}`,
            );
          } catch (e) {
            const msg = e instanceof Error ? e.message : "Unknown error";
            toast.error("Failed to create task", { description: msg });
          }
        },
      },
    ];
  }, [projectId, query, router, workspaceId]);

  const allItems = React.useMemo<CommandItem[]>(() => {
    const q = query.trim();

    const head: CommandItem[] = [];
    if (!q && recentEntitiesItems.length > 0) head.push(...recentEntitiesItems);

    if (!q && recentItems.length > 0) head.push(...recentItems);

    if (q && contextualCreateItems.length > 0)
      head.push(...contextualCreateItems);

    return [...head, ...baseItems];
  }, [
    baseItems,
    contextualCreateItems,
    query,
    recentEntitiesItems,
    recentItems,
  ]);

  const filtered = React.useMemo(() => {
    const q = query.trim();
    const scored = allItems
      .map((it) => ({ it, score: scoreItem(q, it) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.it);

    if (q) return scored.filter((it) => it.group !== "recent");
    return scored;
  }, [allItems, query]);

  const rows = React.useMemo<CommandRow[]>(() => {
    const out: CommandRow[] = [];
    const seen = new Set<CommandGroupId>();

    for (const it of filtered) {
      if (!seen.has(it.group)) {
        seen.add(it.group);
        out.push({ kind: "group", id: it.group, label: groupLabel(it.group) });
      }
      out.push({ kind: "item", item: it });
    }

    return out;
  }, [filtered]);

  const itemRows = React.useMemo(() => {
    return rows.filter(
      (r): r is { kind: "item"; item: CommandItem } => r.kind === "item",
    );
  }, [rows]);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  React.useEffect(() => {
    setActiveIndex((idx) => Math.max(0, Math.min(idx, itemRows.length - 1)));
  }, [itemRows.length]);

  const pushRecent = React.useCallback(
    (id: string) => {
      const next = [id, ...recentIds.filter((x) => x !== id)].slice(
        0,
        MAX_RECENTS,
      );
      setRecentIds(next);
      safeWriteRecents(next);
    },
    [recentIds],
  );

  const runItem = React.useCallback(
    (item: CommandItem) => {
      onOpenChange(false);

      if (
        !item.ephemeral &&
        item.group !== "recent" &&
        item.group !== "recentEntities"
      ) {
        pushRecent(item.id);
      }

      window.setTimeout(async () => {
        if (item.action) {
          await item.action();
          return;
        }
        if (item.href) {
          router.push(item.href);
        }
      }, 40);
    },
    [onOpenChange, pushRecent, router],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, itemRows.length - 1));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
      return;
    }
    if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(Math.max(0, itemRows.length - 1));
      return;
    }
    if (e.key === "Enter") {
      const row = itemRows[activeIndex];
      if (!row) return;
      e.preventDefault();
      runItem(row.item);
      return;
    }
    if (e.key === "Escape") {
      onOpenChange(false);
    }
  };

  const activeItem = itemRows[activeIndex]?.item;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "p-0 gap-0 overflow-hidden",
          "border border-muted/60 bg-background/70 backdrop-blur",
          "rounded-2xl",
        )}
        onKeyDown={onKeyDown}
      >
        <DialogHeader className="px-4 pt-4 pb-3">
          <DialogTitle className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              Command Palette
            </span>
            <div className="flex items-center gap-2">
              {projectId ? (
                <Badge variant="secondary" className="text-[11px]">
                  Project context
                </Badge>
              ) : null}
              <Badge variant="outline" className="text-[11px]">
                {kbdLabel()}
              </Badge>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="px-4 pb-4">
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              projectId
                ? "Search… (type to create task in this project)"
                : "Search actions, pages, entities…"
            }
            className="h-10"
          />

          <div className="mt-3 rounded-2xl border border-muted/60 bg-background/50">
            {itemRows.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground">
                No results. Try a different query.
              </div>
            ) : (
              <div className="max-h-[380px] overflow-auto p-2">
                {rows.map((row, idx) => {
                  if (row.kind === "group") {
                    return (
                      <div
                        key={`group-${row.id}-${idx}`}
                        className="px-2 pt-2 pb-1 flex items-center justify-between"
                      >
                        <div className="text-[11px] uppercase tracking-wide text-muted-foreground/80">
                          {row.label}
                        </div>
                        <Badge variant="outline" className="text-[10px]">
                          {groupBadge(row.id)}
                        </Badge>
                      </div>
                    );
                  }

                  const it = row.item;
                  const itemIndex = itemRows.findIndex(
                    (r) => r.item.id === it.id,
                  );
                  const active = itemIndex === activeIndex;

                  return (
                    <button
                      key={it.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(itemIndex)}
                      onClick={() => runItem(it)}
                      className={cn(
                        "w-full text-left rounded-xl p-3 transition",
                        "border border-transparent",
                        active
                          ? "bg-blue-600/10 border-blue-600/20"
                          : "hover:bg-blue-600/6 hover:border-blue-600/15",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={cn(
                              "mt-0.5 text-muted-foreground",
                              active && "text-foreground",
                            )}
                          >
                            {it.icon ?? <Search className="h-4 w-4" />}
                          </span>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="text-sm font-medium truncate">
                                {it.label}
                              </div>
                              {it.badge ? (
                                <Badge
                                  variant={
                                    it.badge === "Live"
                                      ? "secondary"
                                      : "outline"
                                  }
                                  className="text-[10px]"
                                >
                                  {it.badge}
                                </Badge>
                              ) : null}
                            </div>

                            {it.description ? (
                              <div className="mt-1 text-xs text-muted-foreground line-clamp-2">
                                {it.description}
                              </div>
                            ) : null}
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-2 text-xs text-muted-foreground">
                          {active ? (
                            <CornerDownLeft className="h-4 w-4" />
                          ) : null}
                        </div>
                      </div>
                    </button>
                  );
                })}

                <Separator className="my-2" />

                <div className="px-2 pb-1 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-muted-foreground">
                    Tips: use <span className="font-mono">↑</span> /{" "}
                    <span className="font-mono">↓</span>,{" "}
                    <span className="font-mono">Enter</span>,{" "}
                    <span className="font-mono">Esc</span>
                    {activeItem?.group === "recent" ? (
                      <span className="ml-2 text-muted-foreground/70">
                        · Commands stored locally
                      </span>
                    ) : activeItem?.group === "recentEntities" ? (
                      <span className="ml-2 text-muted-foreground/70">
                        · Real entities (local)
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      className="h-8"
                    >
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
