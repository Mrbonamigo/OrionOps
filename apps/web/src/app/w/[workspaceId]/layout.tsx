"use client";

import Link from "next/link";
import { usePathname, useParams } from "next/navigation";

import { AuroraBackground } from "@/components/aurora-background";

function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href;

  return (
    <Link
      href={href}
      className={[
        "block rounded-xl px-3 py-2 text-sm transition",
        active
          ? "bg-blue-600/10 text-foreground border border-blue-600/15"
          : "text-muted-foreground hover:bg-blue-600/8 hover:text-foreground",
      ].join(" ")}
    >
      {label}
    </Link>
  );
}

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ workspaceId: string }>();
  const workspaceIdRaw = params?.workspaceId;
  const workspaceId = Array.isArray(workspaceIdRaw)
    ? workspaceIdRaw[0]
    : workspaceIdRaw;

  if (!workspaceId) return null;

  return (
    <div className="relative min-h-screen">
      <AuroraBackground />

      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          {/* Sidebar */}
          <aside className="h-fit rounded-2xl border border-muted/60 bg-card/65 backdrop-blur p-4">
            <div className="mb-5">
              <div className="text-sm font-semibold tracking-tight">
                <span className="bg-gradient-to-r from-blue-700 via-sky-600 to-indigo-600 bg-clip-text text-transparent">
                  OrionOps
                </span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Workspace: <span className="font-mono">{workspaceId}</span>
              </div>
            </div>

            <nav className="space-y-1.5">
              <NavLink href={`/w/${workspaceId}`} label="Dashboard" />
              <NavLink href={`/w/${workspaceId}/projects`} label="Projects" />
              <NavLink href={`/w/${workspaceId}/members`} label="Members" />
              <NavLink href={`/w/${workspaceId}/audit`} label="Audit (Live)" />
            </nav>

            <div className="mt-5 border-t border-muted/60 pt-4">
              <Link
                href="/"
                className="text-sm text-muted-foreground hover:text-foreground transition"
              >
                ← Switch workspace
              </Link>
            </div>
          </aside>

          {/* Content */}
          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
