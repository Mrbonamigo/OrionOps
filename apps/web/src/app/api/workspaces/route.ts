// apps/web/src/app/api/workspaces/route.ts
import { NextResponse } from "next/server";

function join(base: string, path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return new URL(p, base).toString();
}

function getApiBase() {
  // Prefer server-only API_URL if you have it, fallback to NEXT_PUBLIC_API_URL
  return (
    process.env.API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "http://localhost:3001"
  );
}

export async function GET(req: Request) {
  const base = getApiBase();
  const url = join(base, "/workspaces");

  const res = await fetch(url, {
    method: "GET",
    headers: {
      cookie: req.headers.get("cookie") ?? "",
      "content-type": "application/json",
    },
    cache: "no-store",
  });

  const text = await res.text().catch(() => "");
  return new NextResponse(text, {
    status: res.status,
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/json",
    },
  });
}

export async function POST(req: Request) {
  const base = getApiBase();
  const url = join(base, "/workspaces");

  const body = await req.text().catch(() => "");
  const res = await fetch(url, {
    method: "POST",
    headers: {
      cookie: req.headers.get("cookie") ?? "",
      "content-type": "application/json",
    },
    body,
  });

  const text = await res.text().catch(() => "");
  return new NextResponse(text, {
    status: res.status,
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/json",
    },
  });
}
