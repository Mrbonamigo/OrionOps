"use client";

import { useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";

import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type AuditItem = {
  id: string;
  createdAt: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  actorUserId: string | null;
  ip: string | null;
  userAgent: string | null;
  requestId: string | null;
  before: unknown;
  after: unknown;
  metadata: unknown;
};

type AuditResponse = {
  ok: true;
  items: AuditItem[];
  nextCursor: string | null;
};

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

export default function AuditPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceIdRaw = params?.workspaceId;
  const workspaceId = Array.isArray(workspaceIdRaw)
    ? workspaceIdRaw[0]
    : workspaceIdRaw;

  if (!workspaceId) return null;

  const qc = useQueryClient();
  const queryKey = useMemo(
    () => ["audit", workspaceId] as const,
    [workspaceId],
  );

  const q = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => {
      const cursor =
        typeof pageParam === "string" ? `&cursor=${pageParam}` : "";
      return api<AuditResponse>(
        `/workspaces/${workspaceId}/audit?limit=20${cursor}`,
      );
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  useEffect(() => {
    const socket = getSocket();

    // Join the workspace room (server-side auth can be enforced later).
    socket.emit("workspace:join", { workspaceId });

    const onAudit = (evt: AuditItem) => {
      // Prepend into the first page and dedupe by id.
      qc.setQueryData<typeof q.data>(queryKey, (prev) => {
        if (!prev) return prev;

        const already = prev.pages.some((p) =>
          p.items.some((x) => x.id === evt.id),
        );
        if (already) return prev;

        const [first, ...rest] = prev.pages;
        if (!first) return prev;

        const newFirst: AuditResponse = {
          ...first,
          items: [evt, ...first.items],
        };

        return { ...prev, pages: [newFirst, ...rest] };
      });
    };

    socket.on("audit:event", onAudit);
    return () => {
      socket.off("audit:event", onAudit);
    };
  }, [qc, queryKey, workspaceId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-muted/60 bg-background/60 backdrop-blur p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-muted-foreground">Workspace</div>
            <h1 className="text-3xl font-semibold tracking-tight">
              Audit Log <span className="text-muted-foreground">· Live</span>
            </h1>
            <div className="mt-2 text-xs text-muted-foreground">
              workspaceId: <span className="font-mono">{workspaceId}</span>
            </div>
          </div>

          <div className="text-xs text-muted-foreground">
            {q.isFetching ? "syncing..." : "ok"}
          </div>
        </div>
      </div>

      <Card className="border-muted/60 bg-background/60 backdrop-blur">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Latest events</CardTitle>
          <Badge variant="secondary">WebSockets</Badge>
        </CardHeader>

        <CardContent>
          {q.isLoading ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
          ) : q.isError ? (
            <div className="text-sm text-destructive">
              Failed to load audit.
            </div>
          ) : items.length === 0 ? (
            <div className="text-sm text-muted-foreground">No events yet.</div>
          ) : (
            <>
              <AnimatePresence initial={false}>
                <div className="space-y-3">
                  {items.map((it) => (
                    <motion.div
                      key={it.id}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="rounded-xl border border-muted/60 bg-background/70 p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{it.action}</Badge>
                          {it.entityType ? (
                            <span className="text-sm text-muted-foreground">
                              {it.entityType}
                            </span>
                          ) : null}
                        </div>

                        <span className="text-xs text-muted-foreground">
                          {formatDateEn(it.createdAt)}
                        </span>
                      </div>

                      <div className="mt-2 text-xs text-muted-foreground">
                        requestId:{" "}
                        <span className="font-mono">{it.requestId ?? "—"}</span>{" "}
                        · ip: <span className="font-mono">{it.ip ?? "—"}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </AnimatePresence>

              <div className="mt-6 flex justify-center">
                <Button
                  variant="secondary"
                  disabled={!q.hasNextPage || q.isFetchingNextPage}
                  onClick={() => q.fetchNextPage()}
                >
                  {q.isFetchingNextPage
                    ? "Loading..."
                    : q.hasNextPage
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
