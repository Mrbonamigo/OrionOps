"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Clipboard,
  Fingerprint,
  Link as LinkIcon,
  Target,
  User,
} from "lucide-react";

import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { PageBadge, PageHeader } from "@/components/orion/page-header";
import { JsonViewer } from "@/components/orion/json-viewer";
import { JsonDiff } from "@/components/orion/json-diff";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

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

function formatDateShort(value: unknown) {
  if (typeof value !== "string") return "—";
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

function buildSearchHaystack(it: AuditItem) {
  return [
    it.action,
    it.entityType ?? "",
    it.entityId ?? "",
    it.actorUserId ?? "",
    it.requestId ?? "",
    it.ip ?? "",
    it.userAgent ?? "",
  ]
      .join(" ")
      .toLowerCase();
}

function liveStatusLabel(isFetching: boolean, paused: boolean) {
  if (paused) return "paused";
  return isFetching ? "syncing" : "live";
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function dedupeAndPrepend(first: AuditResponse, evt: AuditItem): AuditResponse {
  const nextItems = [evt, ...first.items];
  const capped = nextItems.slice(0, 60);
  return { ...first, items: capped };
}

function computeTopActions(items: AuditItem[]) {
  const map = new Map<string, number>();
  for (const it of items) map.set(it.action, (map.get(it.action) ?? 0) + 1);
  return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
}

type Pinned = {
  requestId?: string;
  entity?: { type: string | null; id: string | null };
};

type Grouped = Array<{ action: string; count: number; items: AuditItem[] }>;

function groupByAction(items: AuditItem[]): Grouped {
  const map = new Map<string, AuditItem[]>();
  for (const it of items) {
    const arr = map.get(it.action) ?? [];
    arr.push(it);
    map.set(it.action, arr);
  }
  return Array.from(map.entries())
      .map(([action, arr]) => ({ action, count: arr.length, items: arr }))
      .sort((a, b) => b.count - a.count);
}

type TaskSnapshot = {
  id?: string;
  title?: string;
  description?: string | null;
  status?: string;
  dueAt?: string | null;
  completedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

function pickTaskSnapshot(value: unknown): TaskSnapshot {
  if (!value || typeof value !== "object") return {};
  const v = value as any;

  return {
    id: typeof v.id === "string" ? v.id : undefined,
    title: typeof v.title === "string" ? v.title : undefined,
    description:
        typeof v.description === "string"
            ? v.description
            : v.description === null
                ? null
                : undefined,
    status: typeof v.status === "string" ? v.status : undefined,
    dueAt: typeof v.dueAt === "string" ? v.dueAt : v.dueAt === null ? null : undefined,
    completedAt:
        typeof v.completedAt === "string"
            ? v.completedAt
            : v.completedAt === null
                ? null
                : undefined,
    createdAt: typeof v.createdAt === "string" ? v.createdAt : undefined,
    updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : undefined,
  };
}

function normalizeStatusLabel(s?: string) {
  if (!s) return "—";
  if (s === "TODO") return "To do";
  if (s === "IN_PROGRESS") return "In progress";
  if (s === "DONE") return "Done";
  if (s === "CANCELED") return "Canceled";
  return s;
}

function statusBadgeVariant(s?: string): "default" | "secondary" | "outline" {
  if (s === "DONE") return "default";
  if (s === "IN_PROGRESS") return "secondary";
  return "outline";
}

function taskDiffRows(before: TaskSnapshot, after: TaskSnapshot) {
  const rows: Array<{
    key: "title" | "status" | "dueAt" | "completedAt" | "description";
    label: string;
    before: string;
    after: string;
    kind: "changed" | "added" | "removed";
    icon: React.ReactNode;
  }> = [];

  const push = (
      key: any,
      label: string,
      icon: React.ReactNode,
      b: unknown,
      a: unknown,
      fmt?: (x: unknown) => string,
  ) => {
    const fb = fmt ? fmt(b) : (b ?? "—");
    const fa = fmt ? fmt(a) : (a ?? "—");

    const bb = fb === null ? "—" : String(fb);
    const aa = fa === null ? "—" : String(fa);

    if (bb === aa) return;

    let kind: "changed" | "added" | "removed" = "changed";
    if ((b === undefined || b === null) && a != null) kind = "added";
    if (b != null && (a === undefined || a === null)) kind = "removed";

    rows.push({ key, label, before: bb, after: aa, kind, icon });
  };

  push(
      "status",
      "Status",
      <Target className="h-4 w-4" />,
      before.status,
      after.status,
      (x) => normalizeStatusLabel(typeof x === "string" ? x : undefined),
  );

  push(
      "completedAt",
      "Completed",
      <Calendar className="h-4 w-4" />,
      before.completedAt,
      after.completedAt,
      (x) => (x ? formatDateShort(x) : "—"),
  );

  push(
      "dueAt",
      "Due",
      <Calendar className="h-4 w-4" />,
      before.dueAt,
      after.dueAt,
      (x) => (x ? formatDateShort(x) : "—"),
  );

  push(
      "title",
      "Title",
      <Fingerprint className="h-4 w-4" />,
      before.title,
      after.title,
      (x) => (typeof x === "string" && x.trim() ? x : "—"),
  );

  push(
      "description",
      "Description",
      <Fingerprint className="h-4 w-4" />,
      before.description,
      after.description,
      (x) => (typeof x === "string" && x.trim() ? x : "—"),
  );

  const order = ["status", "completedAt", "dueAt", "title", "description"];
  rows.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  return rows;
}

function taskPathAlias(): Record<string, string> {
  return {
    "$.title": "Title",
    "$.description": "Description",
    "$.status": "Status",
    "$.dueAt": "Due at",
    "$.completedAt": "Completed at",
    "$.createdAt": "Created at",
    "$.updatedAt": "Updated at",
    "$.id": "Task id",
    "$.projectId": "Project id",
    "$.workspaceId": "Workspace id",
  };
}

function taskPathOrder(): string[] {
  return [
    "$.status",
    "$.completedAt",
    "$.dueAt",
    "$.title",
    "$.description",
    "$.updatedAt",
    "$.createdAt",
    "$.id",
  ];
}

function getProjectIdFromMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const m = metadata as any;
  const projectId = m?.projectId;
  return typeof projectId === "string" && projectId.trim() ? projectId : null;
}

export default function AuditPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceIdRaw = params?.workspaceId;
  const workspaceId = Array.isArray(workspaceIdRaw) ? workspaceIdRaw[0] : workspaceIdRaw;

  if (!workspaceId) return null;

  const qc = useQueryClient();
  const queryKey = useMemo(() => ["audit", workspaceId] as const, [workspaceId]);

  const searchRef = useRef<HTMLInputElement | null>(null);

  const [qText, setQText] = useState("");
  const [selected, setSelected] = useState<AuditItem | null>(null);

  const [actionFilter, setActionFilter] = useState<string | null>(null);
  const [pinned, setPinned] = useState<Pinned>({});
  const [pauseOnOpen, setPauseOnOpen] = useState(true);

  const [groupMode, setGroupMode] = useState(true);
  const [density, setDensity] = useState<"compact" | "detailed">("detailed");

  const [paused, setPaused] = useState(false);
  const bufferedRef = useRef<AuditItem[]>([]);
  const [bufferedCount, setBufferedCount] = useState(0);

  const [flashId, setFlashId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const q = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => {
      const cursor = typeof pageParam === "string" ? `&cursor=${pageParam}` : "";
      return api<AuditResponse>(`/workspaces/${workspaceId}/audit?limit=20${cursor}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const topActions = useMemo(() => computeTopActions(items), [items]);

  const filtered = useMemo(() => {
    const term = qText.trim().toLowerCase();

    return items.filter((it) => {
      if (actionFilter && it.action !== actionFilter) return false;

      if (pinned.requestId && it.requestId !== pinned.requestId) return false;

      if (pinned.entity?.id) {
        if (it.entityId !== pinned.entity.id) return false;
        if (pinned.entity.type && it.entityType !== pinned.entity.type) return false;
      }

      if (!term) return true;
      return buildSearchHaystack(it).includes(term);
    });
  }, [items, qText, actionFilter, pinned]);

  const grouped = useMemo(() => groupByAction(filtered), [filtered]);

  // ✅ IMPORTANT FIX: never return socket from the effect
  useEffect(() => {
    const socket = getSocket();

    socket.emit("workspace:join", { workspaceId });

    const onAudit = (evt: AuditItem) => {
      if (paused) {
        bufferedRef.current = [evt, ...bufferedRef.current].slice(0, 200);
        setBufferedCount(bufferedRef.current.length);
        return;
      }

      qc.setQueryData<typeof q.data>(queryKey, (prev) => {
        if (!prev) return prev;

        const already = prev.pages.some((p) => p.items.some((x) => x.id === evt.id));
        if (already) return prev;

        const [first, ...rest] = prev.pages;
        if (!first) return prev;

        const newFirst: AuditResponse = dedupeAndPrepend(first, evt);
        return { ...prev, pages: [newFirst, ...rest] };
      });

      setFlashId(evt.id);
      window.setTimeout(() => setFlashId((cur) => (cur === evt.id ? null : cur)), 900);
    };

    socket.on("audit:event", onAudit);

    return () => {
      socket.off("audit:event", onAudit);
    };
  }, [workspaceId, paused, qc, queryKey, q.data]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
          target &&
          (target.tagName === "INPUT" ||
              target.tagName === "TEXTAREA" ||
              (target as any).isContentEditable);

      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (e.key.toLowerCase() === "p" && !typing) {
        e.preventDefault();
        if (!paused) setPaused(true);
        else resume();
        return;
      }

      if (e.key.toLowerCase() === "g" && !typing) {
        e.preventDefault();
        setGroupMode((v) => !v);
        return;
      }

      if (e.key.toLowerCase() === "d" && !typing) {
        e.preventDefault();
        setDensity((v) => (v === "detailed" ? "compact" : "detailed"));
        return;
      }

      if (e.key === "Escape") {
        if (selected) setSelected(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paused, selected]);

  const resume = () => {
    const buffered = bufferedRef.current;
    if (buffered.length === 0) {
      setPaused(false);
      return;
    }

    qc.setQueryData<typeof q.data>(queryKey, (prev) => {
      if (!prev) return prev;

      const existingIds = new Set<string>();
      for (const p of prev.pages) for (const it of p.items) existingIds.add(it.id);

      const [first, ...rest] = prev.pages;
      if (!first) return prev;

      let nextFirst = first;
      for (const evt of buffered) {
        if (existingIds.has(evt.id)) continue;
        nextFirst = dedupeAndPrepend(nextFirst, evt);
      }

      return { ...prev, pages: [nextFirst, ...rest] };
    });

    bufferedRef.current = [];
    setBufferedCount(0);
    setPaused(false);
  };

  const status = liveStatusLabel(q.isFetching, paused);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 900);
  };

  const onCopy = async (label: string, value: string | null) => {
    if (!value) return;
    const ok = await copyToClipboard(value);
    showToast(ok ? `Copied ${label}` : `Copy failed`);
  };

  const pinRequestId = (requestId: string | null) => {
    if (!requestId) return;
    setPinned((p) => ({ ...p, requestId }));
    showToast("Pinned requestId");
  };

  const pinEntity = (entityType: string | null, entityId: string | null) => {
    if (!entityId) return;
    setPinned((p) => ({ ...p, entity: { type: entityType, id: entityId } }));
    showToast("Pinned entity");
  };

  const clearInvestigation = () => {
    setActionFilter(null);
    setPinned({});
    setQText("");
  };

  const openDetails = (it: AuditItem) => {
    setSelected(it);
    if (pauseOnOpen) setPaused(true);
  };

  const toggleCollapsed = (action: string) => {
    setCollapsed((prev) => ({ ...prev, [action]: !prev[action] }));
  };

  const isTask = selected?.entityType === "Task";
  const taskBefore = useMemo(
      () => (isTask ? pickTaskSnapshot(selected?.before) : {}),
      [isTask, selected],
  );
  const taskAfter = useMemo(
      () => (isTask ? pickTaskSnapshot(selected?.after) : {}),
      [isTask, selected],
  );
  const taskChanges = useMemo(
      () => (isTask ? taskDiffRows(taskBefore, taskAfter) : []),
      [isTask, taskBefore, taskAfter],
  );

  const projectIdFromMeta = useMemo(
      () => (selected ? getProjectIdFromMetadata(selected.metadata) : null),
      [selected],
  );

  const taskTitle = (taskAfter.title ?? taskBefore.title ?? "Task").trim();
  const taskStatus = taskAfter.status ?? taskBefore.status;

  return (
      <div className="space-y-6">
        <PageHeader
            eyebrow="Workspace"
            title="Audit Log"
            badge={<PageBadge>Live</PageBadge>}
            description={
              <span>
            Investigation console. Shortcuts: <span className="font-mono">/</span>{" "}
                search, <span className="font-mono">p</span> pause,{" "}
                <span className="font-mono">g</span> group,{" "}
                <span className="font-mono">d</span> density.
          </span>
            }
            metrics={[
              { label: "Workspace", value: workspaceId, mono: true },
              { label: "Events", value: items.length, mono: true },
              { label: "Filtered", value: filtered.length, mono: true },
            ]}
            actions={
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                <div className="w-full sm:w-72">
                  <Input
                      ref={(el) => {
                        searchRef.current = el;
                      }}
                      value={qText}
                      onChange={(e) => setQText(e.target.value)}
                      placeholder="Search: action, entity, requestId, ip…"
                  />
                </div>

                <Badge variant="outline" className="justify-center">
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500/80" />
                  {status}
                </Badge>

                {!paused ? (
                    <Button type="button" variant="secondary" onClick={() => setPaused(true)}>
                      Pause
                    </Button>
                ) : (
                    <Button type="button" onClick={resume} className="gap-2">
                      Resume
                      {bufferedCount > 0 ? (
                          <Badge variant="secondary" className="ml-1">
                            {bufferedCount}
                          </Badge>
                      ) : null}
                    </Button>
                )}

                <Button type="button" variant="outline" onClick={() => setGroupMode((v) => !v)}>
                  Group: {groupMode ? "On" : "Off"}
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDensity((v) => (v === "detailed" ? "compact" : "detailed"))}
                >
                  Density: {density === "detailed" ? "Detailed" : "Compact"}
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPauseOnOpen((v) => !v)}
                    title="Toggle: pause live when opening details"
                >
                  Pause on open: {pauseOnOpen ? "On" : "Off"}
                </Button>
              </div>
            }
        />

        {toast ? (
            <div className="fixed right-6 top-6 z-50">
              <div className="rounded-2xl border border-muted/60 bg-background/70 backdrop-blur px-3 py-2 text-xs text-muted-foreground shadow-sm">
                {toast}
              </div>
            </div>
        ) : null}

        <Card className="border-muted/60 bg-background/60 backdrop-blur">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <CardTitle>Filters</CardTitle>
              <Badge variant="secondary">Investigation</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {actionFilter ? (
                  <Badge variant="outline" className="gap-2">
                    action: <span className="font-mono text-foreground">{actionFilter}</span>
                    <button
                        type="button"
                        className="text-muted-foreground hover:text-foreground"
                        onClick={() => setActionFilter(null)}
                        aria-label="Clear action filter"
                    >
                      ×
                    </button>
                  </Badge>
              ) : null}

              {pinned.requestId ? (
                  <Badge variant="outline" className="gap-2">
                    requestId: <span className="font-mono text-foreground">{pinned.requestId}</span>
                    <button
                        type="button"
                        className="text-muted-foreground hover:text-foreground"
                        onClick={() => setPinned((p) => ({ ...p, requestId: undefined }))}
                        aria-label="Unpin requestId"
                    >
                      ×
                    </button>
                  </Badge>
              ) : null}

              {pinned.entity?.id ? (
                  <Badge variant="outline" className="gap-2">
                    entity:{" "}
                    <span className="font-mono text-foreground">
                  {(pinned.entity.type ?? "—") + ":" + (pinned.entity.id ?? "—")}
                </span>
                    <button
                        type="button"
                        className="text-muted-foreground hover:text-foreground"
                        onClick={() => setPinned((p) => ({ ...p, entity: undefined }))}
                        aria-label="Unpin entity"
                    >
                      ×
                    </button>
                  </Badge>
              ) : null}

              <Button type="button" variant="secondary" onClick={clearInvestigation}>
                Clear all
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            <div className="flex flex-wrap gap-2">
              {topActions.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No actions yet.</div>
              ) : (
                  topActions.map(([action, count]) => {
                    const active = actionFilter === action;
                    return (
                        <Button
                            key={action}
                            type="button"
                            size="sm"
                            variant={active ? "default" : "secondary"}
                            onClick={() => setActionFilter((cur) => (cur === action ? null : action))}
                            className="gap-2"
                        >
                          {action}
                          <Badge variant="outline" className="text-[10px]">
                            {count}
                          </Badge>
                        </Button>
                    );
                  })
              )}
            </div>

            {paused && bufferedCount > 0 ? (
                <div className="mt-4 rounded-2xl border border-muted/60 bg-background/70 p-3 text-xs text-muted-foreground">
                  Live is paused.{" "}
                  <span className="font-mono text-foreground">{bufferedCount}</span>{" "}
                  event(s) buffered. Resume to apply.
                </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-muted/60 bg-background/60 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Latest events</CardTitle>
            <Badge variant="secondary">WebSockets</Badge>
          </CardHeader>

          <CardContent>
            {q.isLoading ? (
                <div className="text-sm text-muted-foreground">Loading...</div>
            ) : q.isError ? (
                <div className="space-y-2">
                  <div className="text-sm text-destructive">Failed to load audit.</div>
                  <div className="text-xs text-muted-foreground">
                    {String((q.error as any)?.message ?? "")}
                  </div>
                </div>
            ) : items.length === 0 ? (
                <div className="text-sm text-muted-foreground">No events yet.</div>
            ) : filtered.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  No matches. Try a different filter.
                </div>
            ) : groupMode ? (
                <div className="space-y-3">
                  {grouped.map((g) => {
                    const isCollapsed = collapsed[g.action] ?? false;

                    return (
                        <div key={g.action} className="rounded-2xl border border-muted/60 bg-background/60">
                          <div className="flex items-center justify-between gap-3 p-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <Badge variant="secondary">{g.action}</Badge>
                              <Badge variant="outline" className="text-[10px]">
                                {g.count}
                              </Badge>
                              <span className="text-xs text-muted-foreground truncate">
                          {isCollapsed ? "collapsed" : "expanded"}
                        </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                      setActionFilter((cur) => (cur === g.action ? null : g.action))
                                  }
                              >
                                Filter
                              </Button>
                              <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => toggleCollapsed(g.action)}
                              >
                                {isCollapsed ? "Expand" : "Collapse"}
                              </Button>
                            </div>
                          </div>

                          {!isCollapsed ? (
                              <div className="space-y-2 p-3 pt-0">
                                <AnimatePresence initial={false}>
                                  {g.items.map((it) => {
                                    const isFlash = it.id === flashId;
                                    const compact = density === "compact";

                                    return (
                                        <motion.button
                                            key={it.id}
                                            type="button"
                                            initial={{ opacity: 0, y: -6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.14 }}
                                            onClick={() => openDetails(it)}
                                            className={[
                                              "w-full text-left rounded-xl border p-3 transition",
                                              "border-muted/60 bg-background/70",
                                              "hover:border-blue-600/20 hover:bg-blue-600/5",
                                              isFlash ? "border-blue-600/35 bg-blue-600/10" : "",
                                            ].join(" ")}
                                        >
                                          <div className="flex items-center justify-between gap-3">
                                            <div className="min-w-0 flex items-center gap-2">
                                              {it.entityType ? (
                                                  <Badge variant="outline" className="text-[10px]">
                                                    {it.entityType}
                                                  </Badge>
                                              ) : null}

                                              {it.entityId ? (
                                                  <span className="text-xs text-muted-foreground truncate">
                                        id:{" "}
                                                    <span className="font-mono text-foreground">
                                          {it.entityId}
                                        </span>
                                      </span>
                                              ) : (
                                                  <span className="text-xs text-muted-foreground">—</span>
                                              )}
                                            </div>

                                            <span className="text-xs text-muted-foreground">
                                    {formatDateEn(it.createdAt)}
                                  </span>
                                          </div>

                                          {!compact ? (
                                              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                    <span className="truncate">
                                      requestId:{" "}
                                      <span className="font-mono text-foreground">
                                        {it.requestId ?? "—"}
                                      </span>
                                    </span>

                                                <span>
                                      ip:{" "}
                                                  <span className="font-mono text-foreground">
                                        {it.ip ?? "—"}
                                      </span>
                                    </span>

                                                <span>
                                      actor:{" "}
                                                  <span className="font-mono text-foreground">
                                        {it.actorUserId ?? "—"}
                                      </span>
                                    </span>
                                              </div>
                                          ) : null}
                                        </motion.button>
                                    );
                                  })}
                                </AnimatePresence>
                              </div>
                          ) : null}
                        </div>
                    );
                  })}
                </div>
            ) : (
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                    {filtered.map((it) => {
                      const isFlash = it.id === flashId;
                      const compact = density === "compact";

                      return (
                          <motion.button
                              key={it.id}
                              type="button"
                              initial={{ opacity: 0, y: -8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18 }}
                              onClick={() => openDetails(it)}
                              className={[
                                "w-full text-left rounded-xl border p-4 transition",
                                "border-muted/60 bg-background/70",
                                "hover:border-blue-600/20 hover:bg-blue-600/5",
                                isFlash ? "border-blue-600/35 bg-blue-600/10" : "",
                              ].join(" ")}
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="secondary">{it.action}</Badge>
                                {it.entityType ? (
                                    <Badge variant="outline" className="text-[10px]">
                                      {it.entityType}
                                    </Badge>
                                ) : null}
                              </div>

                              <span className="text-xs text-muted-foreground">
                          {formatDateEn(it.createdAt)}
                        </span>
                            </div>

                            {!compact ? (
                                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="truncate">
                            requestId:{" "}
                            <span className="font-mono text-foreground">
                              {it.requestId ?? "—"}
                            </span>
                          </span>

                                  <span>
                            ip:{" "}
                                    <span className="font-mono text-foreground">
                              {it.ip ?? "—"}
                            </span>
                          </span>

                                  <span>
                            actor:{" "}
                                    <span className="font-mono text-foreground">
                              {it.actorUserId ?? "—"}
                            </span>
                          </span>
                                </div>
                            ) : null}
                          </motion.button>
                      );
                    })}
                  </AnimatePresence>
                </div>
            )}
          </CardContent>
        </Card>

        <Sheet open={!!selected} onOpenChange={(open) => (!open ? setSelected(null) : null)}>
          <SheetContent side="right" className="w-full sm:max-w-[620px]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <span>Audit Event</span>
                {selected ? <Badge variant="secondary">{selected.action}</Badge> : null}
                {selected?.entityType ? <Badge variant="outline">{selected.entityType}</Badge> : null}
              </SheetTitle>

              <SheetDescription>
                {selected ? (
                    <span className="text-xs">
                  {formatDateEn(selected.createdAt)} · id:{" "}
                      <span className="font-mono">{selected.id}</span>
                </span>
                ) : null}
              </SheetDescription>
            </SheetHeader>

            {selected ? (
                <div className="mt-5 space-y-5">
                  {isTask ? (
                      <div className="rounded-2xl border border-muted/60 bg-background/60 backdrop-blur p-4">
                        <div className="flex flex-col gap-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold truncate">{taskTitle}</div>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <Badge variant={statusBadgeVariant(taskStatus)}>
                                  {normalizeStatusLabel(taskStatus)}
                                </Badge>

                                <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            due:{" "}
                                  <span className="font-mono text-foreground">
                              {formatDateShort(taskAfter.dueAt ?? taskBefore.dueAt)}
                            </span>
                          </span>

                                <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            completed:{" "}
                                  <span className="font-mono text-foreground">
                              {formatDateShort(taskAfter.completedAt ?? taskBefore.completedAt)}
                            </span>
                          </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => onCopy("taskId", selected.entityId)}
                                  disabled={!selected.entityId}
                                  className="gap-2"
                              >
                                <Clipboard className="h-4 w-4" />
                                Copy taskId
                              </Button>

                              <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => pinEntity("Task", selected.entityId)}
                                  disabled={!selected.entityId}
                                  className="gap-2"
                                  title="Pin this task"
                              >
                                <Target className="h-4 w-4" />
                                Pin task
                              </Button>

                              {projectIdFromMeta ? (
                                  <Button asChild type="button" size="sm" variant="outline" className="gap-2">
                                    <Link href={`/w/${workspaceId}/projects/${projectIdFromMeta}`}>
                                      <LinkIcon className="h-4 w-4" />
                                      Open project
                                    </Link>
                                  </Button>
                              ) : null}
                            </div>
                          </div>

                          {taskChanges.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-muted/60 bg-background/60 p-3 text-sm text-muted-foreground">
                                No meaningful task field changes detected.
                              </div>
                          ) : (
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="text-sm font-medium">Task changes</div>
                                  <Badge variant="secondary">{taskChanges.length}</Badge>
                                </div>

                                {taskChanges.map((c) => (
                                    <div
                                        key={c.key}
                                        className="rounded-xl border border-muted/60 bg-background/70 p-3"
                                    >
                                      <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span className="text-muted-foreground">{c.icon}</span>
                                          <span className="text-sm font-medium truncate">{c.label}</span>
                                        </div>

                                        <Badge variant="outline" className="text-[10px]">
                                          {c.kind}
                                        </Badge>
                                      </div>

                                      {c.key === "status" ? (
                                          <div className="mt-2 flex items-center gap-2">
                                            <Badge variant={statusBadgeVariant(taskBefore.status)}>
                                              {normalizeStatusLabel(taskBefore.status)}
                                            </Badge>
                                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                            <Badge variant={statusBadgeVariant(taskAfter.status)}>
                                              {normalizeStatusLabel(taskAfter.status)}
                                            </Badge>
                                          </div>
                                      ) : (
                                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                            <div className="rounded-xl border border-muted/60 bg-background/60 p-2">
                                              <div className="text-[10px] text-muted-foreground">before</div>
                                              <div className="mt-1 font-mono text-xs text-foreground/90 break-words">
                                                {c.before}
                                              </div>
                                            </div>

                                            <div className="rounded-xl border border-muted/60 bg-background/60 p-2">
                                              <div className="text-[10px] text-muted-foreground">after</div>
                                              <div className="mt-1 font-mono text-xs text-foreground/90 break-words">
                                                {c.after}
                                              </div>
                                            </div>
                                          </div>
                                      )}
                                    </div>
                                ))}
                              </div>
                          )}
                        </div>
                      </div>
                  ) : null}

                  <div className="rounded-2xl border border-muted/60 bg-background/60 backdrop-blur p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-medium">Context</div>

                      <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => onCopy("requestId", selected.requestId)}
                            disabled={!selected.requestId}
                            className="gap-2"
                        >
                          <Clipboard className="h-4 w-4" />
                          Copy requestId
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => pinRequestId(selected.requestId)}
                            disabled={!selected.requestId}
                            title="Pin requestId"
                        >
                          Pin
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-2 text-xs text-muted-foreground">
                      <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2">
                      <Fingerprint className="h-4 w-4" />
                      entity
                    </span>
                        <span className="font-mono text-foreground">
                      {(selected.entityType ?? "—") + ":" + (selected.entityId ?? "—")}
                    </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2">
                      <User className="h-4 w-4" />
                      actorUserId
                    </span>
                        <span className="font-mono text-foreground">{selected.actorUserId ?? "—"}</span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2">
                      <Clipboard className="h-4 w-4" />
                      requestId
                    </span>
                        <span className="font-mono text-foreground">{selected.requestId ?? "—"}</span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      ip
                    </span>
                        <span className="font-mono text-foreground">{selected.ip ?? "—"}</span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2">
                      <LinkIcon className="h-4 w-4" />
                      userAgent
                    </span>
                        <span className="font-mono text-foreground truncate max-w-[360px]">
                      {selected.userAgent ?? "—"}
                    </span>
                      </div>

                      {projectIdFromMeta ? (
                          <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2">
                        <LinkIcon className="h-4 w-4" />
                        projectId
                      </span>
                            <button
                                type="button"
                                onClick={() => onCopy("projectId", projectIdFromMeta)}
                                className="font-mono text-foreground hover:underline inline-flex items-center gap-2"
                                title="Copy projectId"
                            >
                              {projectIdFromMeta}
                              <Clipboard className="h-4 w-4 text-muted-foreground" />
                            </button>
                          </div>
                      ) : null}
                    </div>
                  </div>

                  <JsonDiff
                      title="Before → After"
                      before={selected.before}
                      after={selected.after}
                      pathAlias={isTask ? taskPathAlias() : undefined}
                      pathOrder={isTask ? taskPathOrder() : undefined}
                      maxDepth={6}
                  />

                  <JsonViewer title="Before (raw)" value={selected.before} />
                  <JsonViewer title="After (raw)" value={selected.after} />
                  <JsonViewer title="Metadata" value={selected.metadata} />
                </div>
            ) : null}
          </SheetContent>
        </Sheet>
      </div>
  );
}