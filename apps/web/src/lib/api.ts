export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:3001";

type ApiErrorPayload = {
  message?: string | string[];
  error?: string;
  statusCode?: number;
};

function joinUrl(base: string, path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return new URL(p, base).toString();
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

  // Try parse JSON if available
  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");

  if (!res.ok) {
    let payload: ApiErrorPayload | null = null;

    if (isJson) {
      try {
        payload = (await res.json()) as ApiErrorPayload;
      } catch {
        payload = null;
      }
    }

    const msg =
      (Array.isArray(payload?.message)
        ? payload?.message.join(", ")
        : payload?.message) ||
      payload?.error ||
      `Request failed (${res.status})`;

    const err = new Error(msg);
    (err as any).status = res.status;
    (err as any).payload = payload;
    throw err;
  }

  if (!isJson) {
    // If endpoint returns empty body or non-json, return as any
    return (await res.text()) as any;
  }

  return (await res.json()) as T;
}
