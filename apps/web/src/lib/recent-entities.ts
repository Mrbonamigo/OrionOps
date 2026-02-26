// apps/web/src/lib/recent-entities.ts

export type RecentEntityType = "workspace" | "project" | "task";

export type RecentEntity = {
  type: RecentEntityType;
  workspaceId: string;
  id: string;
  label: string;
  href: string;
  updatedAt: number;
};

const KEY = "orionops.recentEntities.v1";
const MAX = 8;

function safeRead(): RecentEntity[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    const normalized: RecentEntity[] = parsed
      .filter((x) => x && typeof x === "object")
      .map((x: any) => ({
        type: x.type as RecentEntityType,
        workspaceId: String(x.workspaceId ?? ""),
        id: String(x.id ?? ""),
        label: String(x.label ?? ""),
        href: String(x.href ?? ""),
        updatedAt: Number(x.updatedAt ?? Date.now()),
      }))
      .filter((x) => x.workspaceId && x.id && x.label && x.href);

    return normalized;
  } catch {
    return [];
  }
}

function safeWrite(items: RecentEntity[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function pushRecentEntity(input: Omit<RecentEntity, "updatedAt">) {
  const now = Date.now();
  const current = safeRead();

  const nextItem: RecentEntity = { ...input, updatedAt: now };

  const next = [
    nextItem,
    ...current.filter(
      (x) =>
        !(
          x.type === nextItem.type &&
          x.workspaceId === nextItem.workspaceId &&
          x.id === nextItem.id
        ),
    ),
  ].slice(0, MAX);

  safeWrite(next);
}

export function readRecentEntities(opts?: {
  workspaceId?: string;
}): RecentEntity[] {
  const items = safeRead();
  if (opts?.workspaceId) {
    return items.filter((x) => x.workspaceId === opts.workspaceId);
  }
  return items;
}

export function clearRecentEntities() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
