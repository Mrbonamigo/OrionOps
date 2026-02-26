"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

// shadcn/ui
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "CANCELED";

export type TaskLite = {
  id: string;
  title: string;
  status: TaskStatus;
  description?: string | null;
};

function statusLabel(status: TaskStatus): string {
  switch (status) {
    case "TODO":
      return "To do";
    case "IN_PROGRESS":
      return "In progress";
    case "DONE":
      return "Done";
    case "CANCELED":
      return "Canceled";
    default:
      return status;
  }
}

function statusBadgeVariant(
  status: TaskStatus,
): "default" | "secondary" | "outline" {
  if (status === "DONE") return "default";
  if (status === "IN_PROGRESS") return "secondary";
  return "outline";
}

function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <Badge variant={statusBadgeVariant(status)}>{statusLabel(status)}</Badge>
  );
}

const ALL_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE", "CANCELED"];

function nextStatusOptions(current: TaskStatus): TaskStatus[] {
  // Keep it simple: allow moving to any other status.
  return ALL_STATUSES.filter((s) => s !== current);
}

export function TasksBoard({
  tasks,
  onMove,
  isMutating,
  onOpen,
  isLoading,
}: {
  tasks: TaskLite[];
  onMove: (taskId: string, status: TaskStatus) => void;
  isMutating: boolean;
  onOpen: (task: TaskLite) => void;
  isLoading?: boolean;
}) {
  const columns: Array<{ key: TaskStatus; title: string; subtle?: boolean }> = [
    { key: "TODO", title: "To do" },
    { key: "IN_PROGRESS", title: "In progress" },
    { key: "DONE", title: "Done" },
    { key: "CANCELED", title: "Canceled", subtle: true },
  ];

  const grouped = React.useMemo(() => {
    const base: Record<TaskStatus, TaskLite[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: [],
      CANCELED: [],
    };

    for (const t of tasks) base[t.status].push(t);

    // Optional: stable-ish ordering (keeps UI from jumping)
    for (const k of ALL_STATUSES)
      base[k].sort((a, b) => a.title.localeCompare(b.title));

    return base;
  }, [tasks]);

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {columns.map((col) => {
        const list = grouped[col.key];

        return (
          <section key={col.key} className="space-y-3">
            <header className="flex items-center justify-between">
              <h3
                className={cn(
                  "text-sm font-medium",
                  col.subtle && "text-muted-foreground",
                )}
              >
                {col.title}
              </h3>
              <Badge variant="outline">{isLoading ? "—" : list.length}</Badge>
            </header>

            <div className="space-y-3 rounded-2xl border bg-card p-3">
              {isLoading ? (
                <>
                  {/* Simple loading skeleton */}
                  <div className="h-16 animate-pulse rounded-2xl border bg-muted/30" />
                  <div className="h-16 animate-pulse rounded-2xl border bg-muted/30" />
                  <div className="h-16 animate-pulse rounded-2xl border bg-muted/30" />
                </>
              ) : list.length === 0 ? (
                <div className="rounded-xl border border-dashed p-4 text-xs text-muted-foreground">
                  Nothing here yet.
                </div>
              ) : null}

              {!isLoading
                ? list.map((t) => (
                    <Card key={t.id} className="rounded-2xl p-3">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onOpen(t)}
                          className="min-w-0 flex-1 text-left"
                          aria-label={`Open task: ${t.title}`}
                        >
                          <p
                            className={cn(
                              "text-sm",
                              t.status === "CANCELED" &&
                                "text-muted-foreground line-through",
                            )}
                          >
                            {t.title}
                          </p>

                          {t.description ? (
                            <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                              {t.description}
                            </p>
                          ) : null}
                        </button>

                        <div className="flex flex-col items-end gap-2">
                          <StatusBadge status={t.status} />

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                disabled={isMutating}
                                aria-label={`Move task: ${t.title}`}
                              >
                                Move
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end" className="w-44">
                              <DropdownMenuLabel>Move to…</DropdownMenuLabel>
                              <DropdownMenuSeparator />

                              {nextStatusOptions(t.status).map((s) => (
                                <DropdownMenuItem
                                  key={s}
                                  onClick={() => onMove(t.id, s)}
                                  disabled={isMutating}
                                >
                                  <span className="mr-2 inline-flex">
                                    <Badge variant={statusBadgeVariant(s)}>
                                      {statusLabel(s)}
                                    </Badge>
                                  </span>
                                  <span className="truncate">
                                    {statusLabel(s)}
                                  </span>
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </Card>
                  ))
                : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}
