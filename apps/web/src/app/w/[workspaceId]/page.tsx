"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";

import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Workspace = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

type Project = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
};

type Member = {
  user: { id: string; email: string; name: string | null };
  role: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
  createdAt: string;
};

type AuditItem = {
  id: string;
  createdAt: string;
  action: string;
  entityType: string | null;
  requestId: string | null;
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

export default function WorkspaceDashboardPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceIdRaw = params?.workspaceId;
  const workspaceId = Array.isArray(workspaceIdRaw)
    ? workspaceIdRaw[0]
    : workspaceIdRaw;

  if (!workspaceId) return null;

  const qc = useQueryClient();

  const workspaceQ = useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: () =>
      api<{ workspace: Workspace; role: Member["role"] }>(
        `/workspaces/${workspaceId}`,
      ),
  });

  const projectsQ = useQuery({
    queryKey: ["projects", workspaceId],
    queryFn: () => api<Project[]>(`/workspaces/${workspaceId}/projects`),
  });

  const membersQ = useQuery({
    queryKey: ["members", workspaceId],
    queryFn: () => api<Member[]>(`/workspaces/${workspaceId}/members`),
  });

  const auditPreviewKey = useMemo(
    () => ["audit-preview", workspaceId] as const,
    [workspaceId],
  );

  const auditPreviewQ = useQuery({
    queryKey: auditPreviewKey,
    queryFn: () =>
      api<AuditResponse>(`/workspaces/${workspaceId}/audit?limit=5`),
  });

  // Optional: make the dashboard preview "feel alive" by streaming audit events.
  useEffect(() => {
    const socket = getSocket();
    socket.emit("workspace:join", { workspaceId });

    const onAudit = (evt: AuditItem) => {
      qc.setQueryData<AuditResponse | undefined>(auditPreviewKey, (prev) => {
        if (!prev) return prev;

        const exists = prev.items.some((x) => x.id === evt.id);
        if (exists) return prev;

        // Keep only a small window for the preview.
        const nextItems = [evt, ...prev.items].slice(0, 5);
        return { ...prev, items: nextItems };
      });
    };

    socket.on("audit:event", onAudit);
    return () => {
      socket.off("audit:event", onAudit);
    };
  }, [qc, auditPreviewKey, workspaceId]);

  const workspaceName = workspaceQ.data?.workspace.name ?? "Workspace";
  const role = workspaceQ.data?.role ?? "—";
  const projects = projectsQ.data ?? [];
  const members = membersQ.data ?? [];
  const audit = auditPreviewQ.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-muted/60 bg-background/60 backdrop-blur p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Dashboard</div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {workspaceName}
            </h1>
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="secondary">{role}</Badge>
              <span className="text-xs text-muted-foreground">
                id: <span className="font-mono">{workspaceId}</span>
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <Link href={`/w/${workspaceId}/projects`}>
              <Button variant="secondary">Projects</Button>
            </Link>
            <Link href={`/w/${workspaceId}/audit`}>
              <Button>Audit Live</Button>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-muted/60 bg-background/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{projects.length}</div>
            <div className="mt-1 text-xs text-muted-foreground">
              Total in this workspace
            </div>
          </CardContent>
        </Card>

        <Card className="border-muted/60 bg-background/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Members
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{members.length}</div>
            <div className="mt-1 text-xs text-muted-foreground">
              Users with access
            </div>
          </CardContent>
        </Card>

        <Card className="border-muted/60 bg-background/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{audit.length}</div>
            <div className="mt-1 text-xs text-muted-foreground">
              Recent events (preview)
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity preview */}
      <Card className="border-muted/60 bg-background/60 backdrop-blur">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Activity</CardTitle>
          <Link
            href={`/w/${workspaceId}/audit`}
            className="text-sm text-muted-foreground hover:text-foreground transition"
          >
            open audit →
          </Link>
        </CardHeader>

        <CardContent>
          {auditPreviewQ.isLoading ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
          ) : auditPreviewQ.isError ? (
            <div className="text-sm text-destructive">
              Failed to load activity.
            </div>
          ) : audit.length === 0 ? (
            <div className="text-sm text-muted-foreground">No events yet.</div>
          ) : (
            <AnimatePresence initial={false}>
              <div className="space-y-3">
                {audit.map((it) => (
                  <motion.div
                    key={it.id}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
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
                      <span className="font-mono">{it.requestId ?? "—"}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </AnimatePresence>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
