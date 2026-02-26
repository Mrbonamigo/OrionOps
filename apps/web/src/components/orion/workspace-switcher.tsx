// apps/web/src/components/orion/workspace-switcher.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { pushRecentEntity } from "@/lib/recent-entities";

// shadcn/ui
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ApiWorkspace = { id: string; name: string };

type WorkspacesResponse =
  | { items: ApiWorkspace[] }
  | { workspaces: ApiWorkspace[] }
  | ApiWorkspace[];

function normalizeList(data: unknown): ApiWorkspace[] {
  if (Array.isArray(data)) return data as ApiWorkspace[];
  if (data && typeof data === "object") {
    const d = data as any;
    return (d.items ?? d.workspaces ?? []) as ApiWorkspace[];
  }
  return [];
}

async function fetchWorkspaces(): Promise<ApiWorkspace[]> {
  const res = await fetch("/api/workspaces", { cache: "no-store" });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to load workspaces (${res.status}): ${text || "Unknown error"}`,
    );
  }
  const data = (await res.json()) as WorkspacesResponse;
  return normalizeList(data);
}

async function createWorkspace(name: string): Promise<ApiWorkspace> {
  const res = await fetch("/api/workspaces", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to create workspace (${res.status}): ${text || "Unknown error"}`,
    );
  }

  const data = (await res.json()) as any;
  // tolerate { item }, { workspace }, or direct
  return (data.item ?? data.workspace ?? data) as ApiWorkspace;
}

export function WorkspaceSwitcher({
  currentWorkspaceId,
  className,
}: {
  currentWorkspaceId: string;
  className?: string;
}) {
  const router = useRouter();

  const [items, setItems] = React.useState<ApiWorkspace[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createName, setCreateName] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  const current = React.useMemo(
    () => items.find((w) => w.id === currentWorkspaceId) ?? null,
    [items, currentWorkspaceId],
  );

  const load = React.useCallback(async () => {
    try {
      setLoading(true);
      const list = await fetchWorkspaces();
      setItems(list);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast.error("Failed to load workspaces", { description: msg });
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  React.useEffect(() => {
    // store current as recent entity
    pushRecentEntity({
      type: "workspace",
      id: currentWorkspaceId,
      label: current?.name ?? `Workspace ${currentWorkspaceId}`,
      href: `/w/${currentWorkspaceId}`,
      workspaceId: currentWorkspaceId,
    });
  }, [current?.name, currentWorkspaceId]);

  async function onCreate() {
    const name = createName.trim();
    if (name.length < 2) {
      toast.error("Invalid workspace name", {
        description: "Use at least 2 characters.",
      });
      return;
    }

    try {
      setCreating(true);
      const created = await createWorkspace(name);
      toast.success("Workspace created", { description: created.name });

      setCreateOpen(false);
      setCreateName("");

      // Refresh list and navigate
      await load();
      router.push(`/w/${created.id}`);
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast.error("Failed to create workspace", { description: msg });
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            className={cn("w-full justify-between gap-2 rounded-xl", className)}
          >
            <span className="min-w-0 truncate">
              {current?.name ?? "Workspace"}
              <Badge variant="outline" className="ml-2 text-[10px]">
                {loading ? "…" : "Active"}
              </Badge>
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="start" className="w-[280px]">
          <div className="px-2 py-2 text-xs text-muted-foreground">
            Switch workspace
          </div>

          {loading ? (
            <div className="px-2 py-2 text-sm text-muted-foreground inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading…
            </div>
          ) : items.length === 0 ? (
            <div className="px-2 py-2 text-sm text-muted-foreground">
              No workspaces found.
            </div>
          ) : (
            items.map((w) => {
              const active = w.id === currentWorkspaceId;
              return (
                <DropdownMenuItem key={w.id} asChild>
                  <Link
                    href={`/w/${w.id}`}
                    className={cn(
                      "flex items-center justify-between",
                      active && "font-medium",
                    )}
                  >
                    <span className="min-w-0 truncate">{w.name}</span>
                    {active ? <Check className="h-4 w-4" /> : null}
                  </Link>
                </DropdownMenuItem>
              );
            })
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => setCreateOpen(true)}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            New workspace…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Create workspace</DialogTitle>
          </DialogHeader>

          <div className="space-y-2">
            <Label>Name</Label>
            <Input
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              placeholder="e.g. OrionOps HQ"
              disabled={creating}
              onKeyDown={(e) => {
                if (e.key === "Enter") void onCreate();
              }}
            />
            <p className="text-xs text-muted-foreground">
              Enterprise vibes tip: name it like a sci-fi org.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button onClick={() => void onCreate()} disabled={creating}>
              {creating ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating…
                </span>
              ) : (
                "Create"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
