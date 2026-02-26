export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:3001";

type AppErrorPayload = {
  ok?: false;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
  meta?: {
    requestId?: string;
    path?: string;
    method?: string;
    timestamp?: string;
  };
};

type LegacyApiErrorPayload = {
  message?: string | string[];
  error?: string;
  statusCode?: number;
};

function joinUrl(base: string, path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return new URL(p, base).toString();
}

function pickErrorMessage(payload: unknown, status: number) {
  const p = payload as AppErrorPayload | LegacyApiErrorPayload | null;

  // New backend error format: { ok:false, error:{ message } }
  const appMsg = (p as AppErrorPayload)?.error?.message;
  if (typeof appMsg === "string" && appMsg.trim()) return appMsg;

  // Legacy Nest format: { message: string | string[] }
  const legacy = p as LegacyApiErrorPayload;
  const legacyMsg = Array.isArray(legacy?.message)
    ? legacy.message.join(", ")
    : legacy?.message;

  if (typeof legacyMsg === "string" && legacyMsg.trim()) return legacyMsg;

  if (typeof legacy?.error === "string" && legacy.error.trim())
    return legacy.error;

  return `Request failed (${status})`;
}

export async function api<T = unknown>(
  path: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const url = joinUrl(API_URL, path);

  const headers = new Headers(init?.headers);

  // If json body provided, serialize and set headers
  let body = init?.body;
  if (init && "json" in init && init.json !== undefined) {
    body = JSON.stringify(init.json);
    if (!headers.has("Content-Type"))
      headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...init,
    body,
    // Critical for cookie-based auth across ports
    credentials: "include",
    headers,
  });

  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");

  if (!res.ok) {
    let payload: unknown = null;

    if (isJson) {
      try {
        payload = await res.json();
      } catch {
        payload = null;
      }
    }

    const msg = pickErrorMessage(payload, res.status);

    const err = new Error(msg);
    (err as any).status = res.status;
    (err as any).payload = payload;
    (err as any).requestId =
      (payload as any)?.meta?.requestId ||
      res.headers.get("x-request-id") ||
      null;

    throw err;
  }

  if (!isJson) {
    return (await res.text()) as any;
  }

  return (await res.json()) as T;
}
