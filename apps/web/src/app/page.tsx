import Link from "next/link";

// shadcn/ui
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

// icons
import { ArrowRight, ShieldCheck, Zap, Users, ScrollText } from "lucide-react";

function GradientBg() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-1/2 top-[-240px] h-[640px] w-[640px] -translate-x-1/2 rounded-full bg-zinc-800/25 blur-3xl" />
      <div className="absolute bottom-[-260px] right-[-260px] h-[680px] w-[680px] rounded-full bg-zinc-700/10 blur-3xl" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_55%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.2),rgba(0,0,0,0.8))]" />
    </div>
  );
}

function Container({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl px-6">{children}</div>;
}

export default function MarketingHomePage() {
  return (
    <div className="relative min-h-screen bg-black text-zinc-100">
      <GradientBg />

      <header className="relative z-10 border-b border-zinc-900/80">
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
              <Link href="/pricing" className="hover:text-zinc-100">
                Pricing
              </Link>
              <Link href="/security" className="hover:text-zinc-100">
                Security
              </Link>
              <Link href="/changelog" className="hover:text-zinc-100">
                Changelog
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <Button
                asChild
                variant="outline"
                className="rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
              >
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild className="rounded-2xl">
                <Link href="/register">
                  Get started <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </Container>
      </header>

      <main className="relative z-10">
        <Container>
          <div className="py-16 md:py-24">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/40 px-3 py-1 text-xs text-zinc-300 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-blue-400/80" />
              Multi-tenant · RBAC · Audit · Realtime · 2FA
            </div>

            <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
              Projects and tasks, in sync —{" "}
              <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                always.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base text-zinc-300 md:text-lg">
              OrionOps is a workspace-first system built for clarity:
              permissions, audit trails, and real-time visibility — without
              turning your team into spreadsheet archaeologists.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="h-11 rounded-2xl">
                <Link href="/register">
                  Create your workspace <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
              >
                <Link href="/app">Open app</Link>
              </Button>
            </div>

            <div className="mt-10 grid gap-3 md:grid-cols-3">
              <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <ShieldCheck className="h-4 w-4 text-emerald-300" />
                    Security-first
                  </div>
                  <p className="mt-2 text-sm text-zinc-300">
                    2FA-ready, RBAC guards, and audit logs built into the
                    foundation.
                  </p>
                </CardContent>
              </Card>

              <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Zap className="h-4 w-4 text-blue-300" />
                    Fast workflows
                  </div>
                  <p className="mt-2 text-sm text-zinc-300">
                    Clean UI, clear states, and real-time updates where it
                    matters.
                  </p>
                </CardContent>
              </Card>

              <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Users className="h-4 w-4 text-indigo-300" />
                    Team-ready
                  </div>
                  <p className="mt-2 text-sm text-zinc-300">
                    Workspaces, members, invites, and roles designed for
                    multi-tenant SaaS.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="pb-16 md:pb-24">
            <div className="grid gap-4 md:grid-cols-2">
              {[
                {
                  title: "Auditability",
                  desc: "Track who did what, when — with an audit log that’s actually readable.",
                },
                {
                  title: "Permission model",
                  desc: "Owner/Admin/Member/Viewer roles baked into routes and actions.",
                },
                {
                  title: "Realtime",
                  desc: "Updates that feel instant — without a mess of edge cases.",
                },
                {
                  title: "Built to scale",
                  desc: "Monorepo + API + web + worker structure that grows with the product.",
                },
              ].map((x) => (
                <Card
                  key={x.title}
                  className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur"
                >
                  <CardContent className="p-6">
                    <p className="text-sm font-medium text-zinc-100">
                      {x.title}
                    </p>
                    <p className="mt-2 text-sm text-zinc-300">{x.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-center justify-between gap-3 rounded-3xl border border-zinc-800 bg-zinc-950/60 p-6 backdrop-blur md:flex-row">
              <div>
                <p className="text-sm font-medium text-zinc-100">
                  Ready to try it?
                </p>
                <p className="mt-1 text-sm text-zinc-300">
                  Create an account and spin up your first workspace.
                </p>
              </div>
              <div className="flex gap-2">
                <Button asChild className="rounded-2xl">
                  <Link href="/register">
                    Get started <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                >
                  <Link href="/security">
                    <ScrollText className="mr-2 h-4 w-4" />
                    Security
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </main>

      <footer className="relative z-10 border-t border-zinc-900/80 py-10">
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
    </div>
  );
}
