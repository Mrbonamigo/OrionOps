"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { TasksBoard, type TaskLite, type TaskStatus } from "./tasks-board";

type TasksListResponse =
  | { ok: true; data: { tasks: TaskLite[] }; page?: unknown }
  | { tasks: TaskLite[] }; // fallback

type TaskPatchResponse =
  | { item: TaskLite }
  | { ok: true; data: { task: TaskLite } };

function extractTasks(payload: TasksListResponse): TaskLite[] {
  if (!payload) return [];
  // Standardized API shape
  if ("ok" in payload && payload.ok && (payload as any).data?.tasks) {
    return (payload as any).data.tasks as TaskLite[];
  }
  // Fallback
  if ((payload as any).tasks) return (payload as any).tasks as TaskLite[];
  return [];
}

function extractPatchedTask(payload: TaskPatchResponse): TaskLite | null {
  if (!payload) return null;
  if ((payload as any).item) return (payload as any).item as TaskLite;
  if ("ok" in payload && (payload as any).ok && (payload as any).data?.task) {
    return (payload as any).data.task as TaskLite;
  }
  return null;
}

export function TasksBoardContainer({
  workspaceId,
  projectId,
  onOpen,
}: {
  workspaceId: string;
  projectId: string;
  onOpen: (task: TaskLite) => void;
}) {
  const queryClient = useQueryClient();

  const queryKey = React.useMemo(
    () => [
      "tasks",
      workspaceId,
      projectId,
      { take: 200, sortBy: "createdAt", order: "desc" },
    ],
    [workspaceId, projectId],
  );

  const tasksQuery = useQuery({
    queryKey,
    queryFn: async () => {
      // Uses Next BFF route: /api/w/:workspaceId/projects/:projectId/tasks
      const res = await api<TasksListResponse>(
        `/api/w/${workspaceId}/projects/${projectId}/tasks?take=200&sortBy=createdAt&order=desc`,
      );
      return extractTasks(res);
    },
  });

  const patchMutation = useMutation({
    mutationFn: async (vars: { taskId: string; status: TaskStatus }) => {
      // Uses Next BFF route: /api/w/:workspaceId/projects/:projectId/tasks/:taskId
      const res = await api<TaskPatchResponse>(
        `/api/w/${workspaceId}/projects/${projectId}/tasks/${vars.taskId}`,
        { method: "PATCH", json: { status: vars.status } },
      );
      return extractPatchedTask(res);
    },

    onMutate: async (vars) => {
      // Optimistic update: move task status immediately.
      await queryClient.cancelQueries({ queryKey });

      const prev = queryClient.getQueryData<TaskLite[]>(queryKey) ?? [];

      queryClient.setQueryData<TaskLite[]>(queryKey, (current) => {
        const cur = current ?? [];
        return cur.map((t) =>
          t.id === vars.taskId ? { ...t, status: vars.status } : t,
        );
      });

      return { prev };
    },

    onError: (_err, _vars, ctx) => {
      // Roll back if server rejects.
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
    },

    onSuccess: (patched) => {
      // Normalize to server truth (if returned).
      if (!patched) return;

      queryClient.setQueryData<TaskLite[]>(queryKey, (current) => {
        const cur = current ?? [];
        const idx = cur.findIndex((t) => t.id === patched.id);
        if (idx === -1) return cur;
        const next = cur.slice();
        next[idx] = { ...next[idx], ...patched };
        return next;
      });
    },

    onSettled: async () => {
      // Ensure we converge to server truth eventually.
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  const onMove = React.useCallback(
    (taskId: string, status: TaskStatus) => {
      patchMutation.mutate({ taskId, status });
    },
    [patchMutation],
  );

  return (
    <TasksBoard
      tasks={tasksQuery.data ?? []}
      onMove={onMove}
      isMutating={patchMutation.isPending}
      onOpen={onOpen}
      isLoading={tasksQuery.isLoading}
    />
  );
}
