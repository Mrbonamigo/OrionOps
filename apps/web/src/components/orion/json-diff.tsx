"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type DiffKind = "added" | "removed" | "changed";

export type DiffRow = {
  path: string;
  kind: DiffKind;
  before?: string;
  after?: string;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

function preview(value: unknown) {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return `Array(${value.length})`;
  if (isPlainObject(value)) return "Object";
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function flatten(
  value: unknown,
  out: Map<string, string>,
  path = "$",
  depth = 0,
  maxDepth = 6,
) {
  if (depth > maxDepth) {
    out.set(path, preview(value));
    return;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      out.set(path, "Array(0)");
      return;
    }
    for (let i = 0; i < value.length; i++) {
      flatten(value[i], out, `${path}[${i}]`, depth + 1, maxDepth);
    }
    return;
  }

  if (isPlainObject(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) {
      out.set(path, "Object{}");
      return;
    }
    for (const k of keys) {
      flatten((value as any)[k], out, `${path}.${k}`, depth + 1, maxDepth);
    }
    return;
  }

  out.set(path, preview(value));
}

function computeDiff(before: unknown, after: unknown, maxDepth: number) {
  const a = new Map<string, string>();
  const b = new Map<string, string>();

  flatten(before, a, "$", 0, maxDepth);
  flatten(after, b, "$", 0, maxDepth);

  const paths = new Set<string>();
  for (const k of a.keys()) paths.add(k);
  for (const k of b.keys()) paths.add(k);

  const rows: DiffRow[] = [];
  for (const path of paths) {
    const av = a.get(path);
    const bv = b.get(path);

    if (av === undefined && bv !== undefined) {
      rows.push({ path, kind: "added", after: bv });
      continue;
    }
    if (av !== undefined && bv === undefined) {
      rows.push({ path, kind: "removed", before: av });
      continue;
    }
    if (av !== bv) {
      rows.push({ path, kind: "changed", before: av, after: bv });
    }
  }

  rows.sort((r1, r2) => r1.path.localeCompare(r2.path));
  return rows;
}

function kindBadge(kind: DiffKind) {
  if (kind === "added") return <Badge variant="secondary">Added</Badge>;
  if (kind === "removed") return <Badge variant="outline">Removed</Badge>;
  return <Badge>Changed</Badge>;
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function labelForPath(path: string, alias?: Record<string, string>) {
  if (!alias) return path;
  return alias[path] ?? path;
}

function orderScore(path: string, order?: string[]) {
  if (!order || order.length === 0) return 10_000;
  const idx = order.indexOf(path);
  return idx === -1 ? 10_000 : idx;
}

function valueBoxClass(kind: DiffKind, side: "before" | "after") {
  if (kind === "added") return side === "after" ? "border-emerald-600/20 bg-emerald-600/5" : "";
  if (kind === "removed") return side === "before" ? "border-rose-600/20 bg-rose-600/5" : "";
  if (kind === "changed")
    return side === "before"
      ? "border-amber-600/20 bg-amber-600/5"
      : "border-sky-600/20 bg-sky-600/5";
  return "";
}

export function JsonDiff({
  before,
  after,
  title = "Diff",
  maxDepth = 6,
  className,
  pathAlias,
  pathOrder,
}: {
  before: unknown;
  after: unknown;
  title?: string;
  maxDepth?: number;
  className?: string;
  pathAlias?: Record<string, string>;
  pathOrder?: string[];
}) {
  const [onlyChanges, setOnlyChanges] = React.useState(true);
  const [copied, setCopied] = React.useState(false);

  const rows = React.useMemo(() => computeDiff(before, after, maxDepth), [before, after, maxDepth]);

  const visible = React.useMemo(() => {
    const base = onlyChanges ? rows : rows;
    const sorted = [...base].sort((a, b) => {
      const sa = orderScore(a.path, pathOrder);
      const sb = orderScore(b.path, pathOrder);
      if (sa !== sb) return sa - sb;
      return a.path.localeCompare(b.path);
    });
    return sorted;
  }, [rows, onlyChanges, pathOrder]);

  const summary = React.useMemo(() => {
    let added = 0;
    let removed = 0;
    let changed = 0;
    for (const r of rows) {
      if (r.kind === "added") added++;
      else if (r.kind === "removed") removed++;
      else changed++;
    }
    return { added, removed, changed, total: rows.length };
  }, [rows]);

  const copyPatch = React.useCallback(async () => {
    const payload = { summary, changes: rows };
    const ok = await copyToClipboard(JSON.stringify(payload, null, 2));
    setCopied(ok);
    window.setTimeout(() => setCopied(false), 900);
  }, [rows, summary]);

  return (
    <section className={cn("space-y-2", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">{title}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{summary.total} changes</span>
            <span>·</span>
            <span className="font-mono">+{summary.added}</span>
            <span className="font-mono">-{summary.removed}</span>
            <span className="font-mono">~{summary.changed}</span>
            <span>·</span>
            <span className="font-mono">depth≤{maxDepth}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {copied ? <Badge variant="secondary">Copied</Badge> : null}

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setOnlyChanges((v) => !v)}
            title="Toggle view"
          >
            {onlyChanges ? "Only changes" : "All"}
          </Button>

          <Button type="button" size="sm" variant="secondary" onClick={copyPatch}>
            Copy patch
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-muted/60 bg-background/60 backdrop-blur">
        {visible.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">No differences detected.</div>
        ) : (
          <div className="max-h-[360px] overflow-auto p-2">
            <div className="space-y-2">
              {visible.map((r) => (
                <div
                  key={`${r.kind}:${r.path}`}
                  className="rounded-xl border border-muted/60 bg-background/70 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {kindBadge(r.kind)}
                      <span className="font-mono text-xs text-foreground truncate">
                        {labelForPath(r.path, pathAlias)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div
                      className={cn(
                        "rounded-xl border border-muted/60 bg-background/60 p-2",
                        valueBoxClass(r.kind, "before"),
                      )}
                    >
                      <div className="text-[10px] text-muted-foreground">before</div>
                      <div className="mt-1 font-mono text-xs text-foreground/90 break-words">
                        {r.before ?? "—"}
                      </div>
                    </div>

                    <div
                      className={cn(
                        "rounded-xl border border-muted/60 bg-background/60 p-2",
                        valueBoxClass(r.kind, "after"),
                      )}
                    >
                      <div className="text-[10px] text-muted-foreground">after</div>
                      <div className="mt-1 font-mono text-xs text-foreground/90 break-words">
                        {r.after ?? "—"}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
