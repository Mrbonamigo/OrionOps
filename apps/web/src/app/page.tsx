import Link from "next/link";

// shadcn/ui
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// icons
import {
  ArrowRight,
  ShieldCheck,
  Zap,
  Users,
  ScrollText,
  Globe,
  Lock,
  Activity,
  KeyRound,
  Sparkles,
  FileText,
  Timer,
  BadgeCheck,
} from "lucide-react";

function GradientBg() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-1/2 top-[-240px] h-[640px] w-[640px] -translate-x-1/2 rounded-full bg-zinc-800/25 blur-3xl" />
      <div className="absolute bottom-[-260px] right-[-260px] h-[680px] w-[680px] rounded-full bg-zinc-700/10 blur-3xl" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_55%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.18),rgba(0,0,0,0.86))]" />
    </div>
  );
}

function Container({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl px-6">{children}</div>;
}

function Pill({
                icon,
                label,
              }: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/40 px-3 py-1 text-xs text-zinc-300 backdrop-blur">
      <span className="text-zinc-400">{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function FeatureCard({
                       title,
                       desc,
                       icon,
                       badge,
                     }: {
  title: string;
  desc: string;
  icon: React.ReactNode;
  badge?: string;
}) {
  return (
    <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <span className="text-zinc-300">{icon}</span>
            {title}
          </div>
          {badge ? (
            <Badge
              variant="secondary"
              className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
            >
              {badge}
            </Badge>
          ) : null}
        </div>
        <p className="mt-2 text-sm text-zinc-300">{desc}</p>
      </CardContent>
    </Card>
  );
}

function PreviewTile({
                       title,
                       subtitle,
                       icon,
                       right,
                       children,
                     }: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <span className="text-zinc-300">{icon}</span>
              <span className="truncate">{title}</span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">{subtitle}</p>
          </div>
          {right ? <div className="shrink-0">{right}</div> : null}
        </div>

        <div className="mt-4">{children}</div>
      </CardContent>
    </Card>
  );
}

function MiniRow({
                   left,
                   right,
                   mono,
                 }: {
  left: string;
  right: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3">
      <div className="text-xs text-zinc-400">{left}</div>
      <div
        className={
          mono
            ? "font-mono text-[11px] text-zinc-200"
            : "text-xs text-zinc-200"
        }
      >
        {right}
      </div>
    </div>
  );
}

export default function MarketingHomePage() {
  const year = new Date().getFullYear();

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
            <div className="flex flex-wrap items-center gap-2">
              <Pill icon={<Globe className="h-3.5 w-3.5" />} label="Multi-tenant" />
              <Pill icon={<Users className="h-3.5 w-3.5" />} label="RBAC + Invites" />
              <Pill icon={<ScrollText className="h-3.5 w-3.5" />} label="Audit trail" />
              <Pill icon={<Zap className="h-3.5 w-3.5" />} label="Realtime-ready" />
              <Pill icon={<Lock className="h-3.5 w-3.5" />} label="2FA support" />
            </div>

            <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
              Projects and tasks, in sync —{" "}
              <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                always.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base text-zinc-300 md:text-lg">
              OrionOps is a workspace-first system built for clarity: permissions,
              audit trails, and real-time visibility — without turning your team
              into spreadsheet archaeologists.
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
                    2FA-ready, RBAC guards, and audit logs built into the foundation.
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
                    Clear UI states, shortcuts, and “find anything” patterns.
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
                    Workspaces, members, invites, and roles designed for multi-tenant SaaS.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Trust strip */}
          <div className="pb-10 md:pb-14">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950/60 p-6 backdrop-blur">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-2 text-sm font-medium text-zinc-100">
                    <BadgeCheck className="h-4 w-4 text-emerald-300" />
                    Enterprise posture, from day zero
                  </div>
                  <p className="mt-2 text-sm text-zinc-300">
                    Audit trail, permission boundaries, and security patterns you can actually build on.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
                  >
                    RBAC
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
                  >
                    Audit Log
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
                  >
                    2FA
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
                  >
                    API Keys (Soon)
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
                  >
                    Rate limiting
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Product preview */}
          <div className="pb-16 md:pb-24">
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <PreviewTile
                  title="Command Center (Preview)"
                  subtitle="Shortcuts, global search, and quick create — the “enterprise keyboard layer”."
                  icon={<Sparkles className="h-4 w-4" />}
                  right={
                    <Badge
                      variant="secondary"
                      className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
                    >
                      Alpha
                    </Badge>
                  }
                >
                  <div className="space-y-3">
                    <MiniRow left="Open palette" right="Ctrl / ⌘ + K" mono />
                    <MiniRow left="Quick create" right="Project • Task" />
                    <MiniRow left="Scope" right="Workspace • Projects • Tasks" />
                  </div>

                  <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs text-zinc-400">Search</div>
                      <div className="font-mono text-[11px] text-zinc-500">
                        “audit logs”, “create task”, “members”
                      </div>
                    </div>
                  </div>
                </PreviewTile>
              </div>

              <div className="lg:col-span-5">
                <PreviewTile
                  title="Security & Access"
                  subtitle="Make permission boundaries boring. That’s the goal."
                  icon={<ShieldCheck className="h-4 w-4" />}
                  right={
                    <Badge
                      variant="secondary"
                      className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
                    >
                      RBAC
                    </Badge>
                  }
                >
                  <div className="space-y-3">
                    <MiniRow left="Roles" right="Owner · Admin · Member · Viewer" />
                    <MiniRow left="2FA" right="TOTP + backup codes" />
                    <MiniRow left="Audit" right="Append-only trail (Live)" />
                  </div>

                  <Separator className="my-4 bg-zinc-800" />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                        <KeyRound className="h-4 w-4 text-zinc-300" />
                        API Keys
                      </div>
                      <p className="mt-2 text-xs text-zinc-400">
                        Scoped access for integrations.
                      </p>
                      <Badge
                        variant="secondary"
                        className="mt-3 border-zinc-800 bg-zinc-900/50 text-zinc-300"
                      >
                        Soon
                      </Badge>
                    </div>

                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                        <Activity className="h-4 w-4 text-zinc-300" />
                        Event Trail
                      </div>
                      <p className="mt-2 text-xs text-zinc-400">
                        “Who did what, when” for every entity.
                      </p>
                      <Badge
                        variant="secondary"
                        className="mt-3 border-zinc-800 bg-zinc-900/50 text-zinc-300"
                      >
                        Live
                      </Badge>
                    </div>
                  </div>
                </PreviewTile>
              </div>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <FeatureCard
                title="Auditability"
                desc="Track who did what, when — with an audit log that’s actually readable."
                icon={<ScrollText className="h-4 w-4" />}
              />
              <FeatureCard
                title="Permission model"
                desc="Owner/Admin/Member/Viewer patterns baked into routes and actions."
                icon={<Users className="h-4 w-4" />}
              />
              <FeatureCard
                title="Realtime-ready"
                desc="Updates that feel instant — without turning your app into a haunted house."
                icon={<Zap className="h-4 w-4" />}
                badge="Soon"
              />
              <FeatureCard
                title="Built to scale"
                desc="Monorepo + API + web structure that grows with the product."
                icon={<FileText className="h-4 w-4" />}
              />
            </div>

            {/* Status / changelog mini */}
            <div className="mt-10 grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                          <Timer className="h-4 w-4 text-zinc-300" />
                          Status (preview)
                        </div>
                        <p className="mt-1 text-xs text-zinc-400">
                          This is a UI placeholder. Later it can be wired to real metrics.
                        </p>
                      </div>

                      <Badge
                        variant="secondary"
                        className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
                      >
                        v0.1 Alpha
                      </Badge>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                        <div className="text-xs text-zinc-400">Uptime</div>
                        <div className="mt-1 text-lg font-semibold text-zinc-100">
                          99.9%
                        </div>
                        <div className="mt-1 text-[11px] text-zinc-500">
                          last 7 days (mock)
                        </div>
                      </div>
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                        <div className="text-xs text-zinc-400">Latency</div>
                        <div className="mt-1 text-lg font-semibold text-zinc-100">
                          120ms
                        </div>
                        <div className="mt-1 text-[11px] text-zinc-500">
                          p95 (mock)
                        </div>
                      </div>
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                        <div className="text-xs text-zinc-400">Incidents</div>
                        <div className="mt-1 text-lg font-semibold text-zinc-100">
                          0
                        </div>
                        <div className="mt-1 text-[11px] text-zinc-500">
                          last 30 days (mock)
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Button
                        asChild
                        variant="outline"
                        className="rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                      >
                        <Link href="/changelog">Open changelog</Link>
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        className="rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                      >
                        <Link href="/security">Security overview</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-5">
                <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                      <ShieldCheck className="h-4 w-4 text-emerald-300" />
                      Security posture
                    </div>
                    <p className="mt-2 text-sm text-zinc-300">
                      Built around predictable boundaries: workspaces, memberships,
                      and role-based access. No “oops, we leaked another tenant”.
                    </p>

                    <div className="mt-4 space-y-3">
                      <MiniRow left="Tenant isolation" right="workspaceId on every entity" />
                      <MiniRow left="Authentication" right="Email + OAuth (Google/GitHub)" />
                      <MiniRow left="2FA" right="TOTP + backup codes" />
                      <MiniRow left="Audit log" right="Append-only trail (Live)" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* CTA */}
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

            {/* FAQ */}
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {[
                {
                  q: "Is OrionOps multi-tenant?",
                  a: "Yes. The core model is workspace-first, designed for tenant isolation patterns.",
                },
                {
                  q: "Do you have audit logs?",
                  a: "Yes. Audit trail is treated as a first-class product surface (live view).",
                },
                {
                  q: "Do you support SSO?",
                  a: "Not yet. OAuth is available today; SSO can be added later as an enterprise module.",
                },
                {
                  q: "Can I generate API keys?",
                  a: "The UI is prepared. Server-side key issuing/scopes is on the roadmap.",
                },
              ].map((x) => (
                <Card
                  key={x.q}
                  className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur"
                >
                  <CardContent className="p-6">
                    <p className="text-sm font-medium text-zinc-100">{x.q}</p>
                    <p className="mt-2 text-sm text-zinc-300">{x.a}</p>
                  </CardContent>
                </Card>
              ))}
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
            © {year} OrionOps. All rights reserved.
          </p>
        </Container>
      </footer>
    </div>
  );
}