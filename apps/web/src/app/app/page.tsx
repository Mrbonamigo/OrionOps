"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { AuroraBackground } from "@/components/aurora-background";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type WorkspaceItem = {
  workspace: {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
  };
  role: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
};

export default function HomePage() {
  const q = useQuery({
    queryKey: ["workspaces"],
    queryFn: () => api<WorkspaceItem[]>("/workspaces"),
  });

  const items = q.data ?? [];

  return (
    <div className="relative min-h-screen">
      <AuroraBackground />

      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Hero */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-blue-600/70" />
            Multi-tenant · RBAC · Audit · Realtime
          </div>

          <h1 className="mt-4 text-4xl font-semibold tracking-tight">
            <span className="bg-gradient-to-r from-blue-700 via-sky-600 to-indigo-600 bg-clip-text text-transparent">
              OrionOps
            </span>
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Select a workspace to open the dashboard. This UI is intentionally
            “product-like”: gradient brand, glass surfaces, and soft depth.
          </p>
        </div>

        <Card className="border-muted/60 bg-card/65 backdrop-blur">
          <CardHeader>
            <CardTitle>Workspaces</CardTitle>
          </CardHeader>

          <CardContent>
            {q.isLoading ? (
              <div className="text-sm text-muted-foreground">Loading...</div>
            ) : q.isError ? (
              <div className="text-sm text-destructive">
                Failed to load workspaces.
              </div>
            ) : items.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                No workspaces found.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {items.map((it) => (
                  <Link
                    key={it.workspace.id}
                    href={`/w/${it.workspace.id}`}
                    className="group"
                  >
                    <div className="relative overflow-hidden rounded-2xl border border-muted/60 bg-card/70 p-4 backdrop-blur transition hover:border-muted">
                      {/* subtle top highlight */}
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-blue-600/10 to-transparent" />

                      <div className="relative flex items-center justify-between">
                        <div className="font-medium">{it.workspace.name}</div>
                        <Badge variant="secondary">{it.role}</Badge>
                      </div>

                      <div className="relative mt-2 text-xs text-muted-foreground">
                        id: <span className="font-mono">{it.workspace.id}</span>
                      </div>

                      <div className="relative mt-4 text-sm text-muted-foreground transition group-hover:text-foreground">
                        Open dashboard →
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
