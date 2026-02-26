"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useParams } from "next/navigation";

import { api } from "@/lib/api";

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

import { PageHeader, PageBadge } from "@/components/orion/page-header";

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
  const [q, setQ] = useState("");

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

  const projects = list.data?.pages.flatMap((p) => p.projects) ?? [];

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return projects;
    return projects.filter((p) => {
      const hay = `${p.name} ${p.description ?? ""} ${p.id}`.toLowerCase();
      return hay.includes(term);
    });
  }, [projects, q]);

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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        badge={<PageBadge>Core Data</PageBadge>}
        description={
          <span>
            Manage projects in this workspace. Use search for fast navigation
            and keep things tidy.
          </span>
        }
        metrics={[
          { label: "Total", value: projects.length, mono: true },
          { label: "Workspace", value: workspaceId, mono: true },
        ]}
        actions={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <div className="w-full sm:w-72">
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search: name, description, id…"
              />
            </div>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button>Create project</Button>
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
                    variant="secondary"
                    onClick={() => setCreateOpen(false)}
                    disabled={create.isPending}
                  >
                    Cancel
                  </Button>

                  <Button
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

      {/* List */}
      <Card className="border-muted/60 bg-background/60 backdrop-blur">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>List</CardTitle>
          <Badge variant="outline" className="text-xs">
            {q.trim()
              ? `Filtered: ${filtered.length}`
              : `Total: ${projects.length}`}
          </Badge>
        </CardHeader>

        <CardContent>
          {list.isLoading ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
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
          ) : projects.length === 0 ? (
            <div className="text-sm text-muted-foreground">
              No projects yet. Create your first one.
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-sm text-muted-foreground">
              No matches. Try a different search.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((p, idx) => (
                <div key={p.id}>
                  <div className="flex items-start justify-between gap-3 rounded-xl border border-muted/60 bg-background/70 p-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="font-medium truncate">{p.name}</div>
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

                  {idx < filtered.length - 1 ? (
                    <Separator className="my-3" />
                  ) : null}
                </div>
              ))}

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
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
