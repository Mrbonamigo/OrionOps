"use client";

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

type Project = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt?: string;
};

type ProjectsResponse = {
  ok: true;
  items: Project[];
  nextCursor: string | null;
};

function normalizeName(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function formatDateEn(value: string) {
  // Use a stable English locale date format.
  // If parsing fails for any reason, fallback to the raw string.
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

  // In rare cases, params may not be ready immediately in a client component.
  if (!workspaceId) return null;

  const qc = useQueryClient();
  const queryKey = useMemo(
    () => ["projects", workspaceId] as const,
    [workspaceId]
  );

  // Toggle pagination depending on your API shape.
  // - If your endpoint returns a plain array: keep false.
  // - If it returns { ok, items, nextCursor }: set true.
  const USE_PAGINATION = false;

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const list = useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam }) => {
      if (!USE_PAGINATION) {
        const arr = await api<Project[]>(
          `/workspaces/${workspaceId}/projects`
        );
        const page: ProjectsResponse = { ok: true, items: arr, nextCursor: null };
        return page;
      }

      const cursor =
        typeof pageParam === "string" ? `&cursor=${pageParam}` : "";
      return api<ProjectsResponse>(
        `/workspaces/${workspaceId}/projects?limit=20${cursor}`
      );
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  const create = useMutation({
    mutationFn: async () => {
      const payload = {
        name: normalizeName(name),
        description: description.trim() === "" ? null : description.trim(),
      };

      return api<Project>(`/workspaces/${workspaceId}/projects`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
      setName("");
      setDescription("");
      setCreateOpen(false);
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-muted/60 bg-background/60 backdrop-blur p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Workspace</div>
            <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <span>
                Total: <span className="font-mono">{items.length}</span>
              </span>
              <span>·</span>
              <span className="font-mono">{workspaceId}</span>
            </div>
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
      </div>

      {/* List */}
      <Card className="border-muted/60 bg-background/60 backdrop-blur">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>List</CardTitle>
          <Badge variant="secondary">RBAC + Audit</Badge>
        </CardHeader>

        <CardContent>
          {list.isLoading ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
          ) : list.isError ? (
            <div className="text-sm text-destructive">
              Failed to load projects.
            </div>
          ) : items.length === 0 ? (
            <div className="text-sm text-muted-foreground">
              No projects yet. Create your first one.
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((p, idx) => (
                <div key={p.id}>
                  <div className="flex items-start justify-between gap-3 rounded-xl border border-muted/60 bg-background/70 p-4">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.name}</div>
                      <div className="mt-1 text-sm text-muted-foreground truncate">
                        {p.description ?? "No description"}
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        id: <span className="font-mono">{p.id}</span>
                      </div>
                    </div>

                    <div className="text-xs text-muted-foreground">
                      {formatDateEn(p.createdAt)}
                    </div>
                  </div>

                  {idx < items.length - 1 ? (
                    <Separator className="my-3" />
                  ) : null}
                </div>
              ))}

              {USE_PAGINATION ? (
                <div className="mt-6 flex justify-center">
                  <Button
                    variant="secondary"
                    disabled={!list.hasNextPage || list.isFetchingNextPage}
                    onClick={() => list.fetchNextPage()}
                  >
                    {list.isFetchingNextPage
                      ? "Loading..."
                      : list.hasNextPage
                        ? "Load more"
                        : "End"}
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
