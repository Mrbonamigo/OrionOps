import Link from "next/link";
import * as React from "react";

import { AuroraBackground } from "@/components/aurora-background";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function Container({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl px-6">{children}</div>;
}

function MarketingChrome({
  children,
  active,
}: {
  children: React.ReactNode;
  active?: "pricing" | "security" | "changelog";
}) {
  return (
    <>
      <header className="relative z-10 border-b border-zinc-900/70 bg-black/20 backdrop-blur">
        <Container>
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-sm font-medium tracking-tight">
                OrionOps
              </span>
              <Badge
                variant="secondary"
                className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
              >
                Beta
              </Badge>
            </Link>

            <nav className="hidden items-center gap-6 text-sm text-zinc-300 md:flex">
              <Link
                href="/pricing"
                className={[
                  "hover:text-zinc-100",
                  active === "pricing" ? "text-zinc-100" : "",
                ].join(" ")}
              >
                Pricing
              </Link>
              <Link
                href="/security"
                className={[
                  "hover:text-zinc-100",
                  active === "security" ? "text-zinc-100" : "",
                ].join(" ")}
              >
                Security
              </Link>
              <Link
                href="/changelog"
                className={[
                  "hover:text-zinc-100",
                  active === "changelog" ? "text-zinc-100" : "",
                ].join(" ")}
              >
                Changelog
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <Button
                asChild
                variant="outline"
                className="rounded-2xl border-zinc-800 bg-zinc-950/70 text-zinc-100 hover:bg-zinc-900"
              >
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild className="rounded-2xl">
                <Link href="/register">Get started</Link>
              </Button>
            </div>
          </div>
        </Container>
      </header>

      <main className="relative z-10">
        <Container>{children}</Container>
      </main>

      <footer className="relative z-10 border-t border-zinc-900/70 bg-black/20 py-10 backdrop-blur">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row">
            <div>
              <div className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-sm font-medium">OrionOps</span>
              </div>
              <p className="mt-2 text-sm text-zinc-400">
                Premium task tracking for teams that like clarity.
              </p>
            </div>

            <div className="flex gap-6 text-sm text-zinc-300">
              <Link href="/pricing" className="hover:text-zinc-100">
                Pricing
              </Link>
              <Link href="/security" className="hover:text-zinc-100">
                Security
              </Link>
              <Link href="/legal/terms" className="hover:text-zinc-100">
                Terms
              </Link>
              <Link href="/legal/privacy" className="hover:text-zinc-100">
                Privacy
              </Link>
            </div>
          </div>

          <p className="mt-8 text-xs text-zinc-600">
            © {new Date().getFullYear()} OrionOps. All rights reserved.
          </p>
        </Container>
      </footer>
    </>
  );
}

export function MarketingLayout(props: {
  children: React.ReactNode;
  active?: "pricing" | "security" | "changelog";
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-black text-zinc-100">
      {/* Same blue aurora background used by /app */}
      <AuroraBackground />

      {/* Extra “premium” overlays for depth/contrast */}
      <div className="pointer-events-none absolute inset-0">
        {/* subtle vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_55%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.10),rgba(0,0,0,0.85))]" />
        {/* mild highlights */}
        <div className="absolute left-1/2 top-[-240px] h-[640px] w-[640px] -translate-x-1/2 rounded-full bg-zinc-800/20 blur-3xl" />
        <div className="absolute bottom-[-260px] right-[-260px] h-[680px] w-[680px] rounded-full bg-zinc-700/10 blur-3xl" />
      </div>

      <div className="relative">
        <MarketingChrome active={props.active}>
          {props.children}
        </MarketingChrome>
      </div>
    </div>
  );
}
