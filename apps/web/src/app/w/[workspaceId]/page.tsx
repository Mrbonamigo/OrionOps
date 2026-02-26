"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  FolderKanban,
  Plus,
  Search,
  Sparkles,
  ArrowRight,
} from "lucide-react";

import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

import { PageBadge, PageHeader } from "@/components/orion/page-header";

// shadcn/ui
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Project = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt?: string;
};

type ProjectsListResponse = {
  ok: true;
  projects: Project[];
  page: {
    nextCursor: string | null;
    take: number;
    direction: "forward" | "backward";
    sortBy: "id" | "createdAt" | "name";
    order: "asc" | "desc";
  };
};

type ProjectCreateResponse = {
  ok: true;
  project: Project;
};

function normalizeName(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function formatDateEn(value: string) {
  try {
    return new Date(value).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

function clampText(value: string, max = 120) {
  const v = value.trim();
  if (v.length <= max) return v;
  return v.slice(0, max - 1) + "…";
}

function byNewest(a: Project, b: Project) {
  // Newest first
  const da = new Date(a.createdAt).getTime();
  const db = new Date(b.createdAt).getTime();
  return db - da;
}

export default function ProjectsPage() {
  const params = useParams<{ workspaceId: string }>();

  const workspaceIdRaw = params?.workspaceId;
  const workspaceId = Array.isArray(workspaceIdRaw)
    ? workspaceIdRaw[0]
    : workspaceIdRaw;

  if (!workspaceId) return null;

  const qc = useQueryClient();
  const queryKey = useMemo(
    () => ["projects", workspaceId] as const,
    [workspaceId],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [qText, setQText] = useState("");
  const [view, setView] = useState<"cards" | "compact">("cards");

  const list = useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam }) => {
      const cursor =
        typeof pageParam === "string" ? `&cursor=${pageParam}` : "";
      const url = `/workspaces/${workspaceId}/projects?take=20&sortBy=id&order=desc${cursor}`;
      return api<ProjectsListResponse>(url);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.page.nextCursor ?? undefined,
  });

  const projectsRaw = list.data?.pages.flatMap((p) => p.projects) ?? [];
  const projects = useMemo(() => {
    const term = qText.trim().toLowerCase();
    const base = [...projectsRaw].sort(byNewest);

    if (!term) return base;

    return base.filter((p) => {
      const hay = `${p.name} ${p.description ?? ""} ${p.id}`.toLowerCase();
      return hay.includes(term);
    });
  }, [projectsRaw, qText]);

  const nextCursor =
    list.data?.pages[list.data.pages.length - 1]?.page.nextCursor ?? null;

  const create = useMutation({
    mutationFn: async () => {
      const payload = {
        name: normalizeName(name),
        description: description.trim() === "" ? undefined : description.trim(),
      };

      return api<ProjectCreateResponse>(`/workspaces/${workspaceId}/projects`, {
        method: "POST",
        json: payload,
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
      setName("");
      setDescription("");
      setCreateOpen(false);
    },
  });

  const loadError = list.isError ? (list.error as any) : null;

  const total = projectsRaw.length;
  const shown = projects.length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        badge={<PageBadge>Core Data</PageBadge>}
        description={
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Browse, create, and jump into a project. Search is instant
            (client-side).
          </span>
        }
        metrics={[
          { label: "workspaceId", value: workspaceId, mono: true },
          { label: "total", value: total, mono: true },
          { label: "shown", value: shown, mono: true },
        ]}
        actions={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <div className="relative w-full sm:w-[320px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder='Search "core", id, description…'
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={view === "cards" ? "default" : "secondary"}
                onClick={() => setView("cards")}
              >
                Cards
              </Button>
              <Button
                type="button"
                variant={view === "compact" ? "default" : "secondary"}
                onClick={() => setView("compact")}
              >
                Compact
              </Button>
            </div>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create
                </Button>
              </DialogTrigger>

              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New project</DialogTitle>
                </DialogHeader>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="text-sm">Name</div>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder='e.g. "Core Platform"'
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="text-sm">Description (optional)</div>
                    <Input
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder='e.g. "Services and automations for this workspace"'
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setCreateOpen(false)}
                    disabled={create.isPending}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="button"
                    onClick={() => create.mutate()}
                    disabled={create.isPending || normalizeName(name) === ""}
                  >
                    {create.isPending ? "Creating..." : "Create"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <Card className="border-muted/60 bg-background/60 backdrop-blur">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5 text-muted-foreground" />
            List
          </CardTitle>

          <div className="flex items-center gap-2">
            {qText.trim() ? (
              <Badge variant="outline" className="text-[11px]">
                filter: <span className="ml-1 font-mono">{qText.trim()}</span>
              </Badge>
            ) : null}

            <Badge variant="secondary">Cursor pagination</Badge>
          </div>
        </CardHeader>

        <CardContent>
          {list.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[86px] rounded-2xl border border-muted/60 bg-background/40 animate-pulse"
                />
              ))}
            </div>
          ) : list.isError ? (
            <div className="space-y-2">
              <div className="text-sm text-destructive">
                Failed to load projects.
              </div>
              {loadError?.requestId ? (
                <div className="text-xs text-muted-foreground">
                  requestId:{" "}
                  <span className="font-mono">{loadError.requestId}</span>
                </div>
              ) : null}
              <div className="text-xs text-muted-foreground">
                {String(loadError?.message ?? "")}
              </div>
            </div>
          ) : projectsRaw.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-muted/60 bg-background/50 p-6">
              <div className="text-sm font-medium">No projects yet</div>
              <div className="mt-1 text-sm text-muted-foreground">
                Create your first project to start organizing tasks.
              </div>
              <div className="mt-4">
                <Button className="gap-2" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create project
                </Button>
              </div>
            </div>
          ) : projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-muted/60 bg-background/50 p-6">
              <div className="text-sm font-medium">No matches</div>
              <div className="mt-1 text-sm text-muted-foreground">
                Try a different search query.
              </div>
              <div className="mt-4">
                <Button variant="secondary" onClick={() => setQText("")}>
                  Clear search
                </Button>
              </div>
            </div>
          ) : (
            <>
              {view === "cards" ? (
                <div className="grid gap-3 md:grid-cols-2">
                  <AnimatePresence initial={false}>
                    {projects.map((p) => (
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className={cn(
                          "rounded-2xl border border-muted/60 bg-background/70 p-4",
                          "hover:border-blue-600/20 hover:bg-blue-600/5 transition",
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <div className="font-medium truncate">
                                {p.name}
                              </div>
                              <Badge variant="outline" className="text-[10px]">
                                Project
                              </Badge>
                            </div>

                            <div className="mt-1 text-sm text-muted-foreground">
                              {p.description
                                ? clampText(p.description, 140)
                                : "No description"}
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {formatDateEn(p.createdAt)}
                              </span>
                              <span className="font-mono">
                                id: {p.id.slice(0, 8)}…
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-2">
                            <Button
                              asChild
                              size="sm"
                              variant="secondary"
                              className="gap-2"
                            >
                              <Link href={`/w/${workspaceId}/projects/${p.id}`}>
                                Open <ArrowRight className="h-4 w-4" />
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                    {projects.map((p, idx) => (
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.14 }}
                      >
                        <div className="flex items-start justify-between gap-3 rounded-xl border border-muted/60 bg-background/70 p-4">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <div className="font-medium truncate">
                                {p.name}
                              </div>
                              <Badge variant="outline" className="text-[10px]">
                                Project
                              </Badge>
                            </div>

                            <div className="mt-1 text-sm text-muted-foreground truncate">
                              {p.description ?? "No description"}
                            </div>

                            <div className="mt-2 text-xs text-muted-foreground">
                              id: <span className="font-mono">{p.id}</span>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <div className="text-xs text-muted-foreground">
                              {formatDateEn(p.createdAt)}
                            </div>

                            <Button asChild size="sm" variant="secondary">
                              <Link href={`/w/${workspaceId}/projects/${p.id}`}>
                                Open
                              </Link>
                            </Button>
                          </div>
                        </div>

                        {idx < projects.length - 1 ? (
                          <Separator className="my-3" />
                        ) : null}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}

              <div className="mt-6 flex justify-center">
                <Button
                  variant="secondary"
                  disabled={!nextCursor || list.isFetchingNextPage}
                  onClick={() => list.fetchNextPage()}
                >
                  {list.isFetchingNextPage
                    ? "Loading..."
                    : nextCursor
                      ? "Load more"
                      : "End"}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
