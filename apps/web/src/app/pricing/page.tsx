// apps/web/src/app/pricing/page.tsx
import Link from "next/link";

import { MarketingLayout } from "@/components/marketing/marketing-layout";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import {
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  Sparkles,
  ShieldCheck,
  Zap,
  Stars,
  HelpCircle,
} from "lucide-react";

type Plan = {
  id: "free" | "pro" | "enterprise";
  title: string;
  price: string;
  priceNote?: string;
  desc: string;
  highlight?: boolean;
  ctaLabel: string;
  ctaHref: string;
  badge?: string;
  icon: React.ReactNode;
  features: { label: string; hint?: string; emphasize?: boolean }[];
  fineprint?: string;
};

function DotGrid() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-60"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08),transparent_55%)]" />
      <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_65%)]">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:32px_32px]" />
      </div>
    </div>
  );
}

function Glow() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute left-1/2 top-[-220px] h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-zinc-800/20 blur-3xl" />
      <div className="absolute -left-40 top-40 h-[520px] w-[520px] rounded-full bg-blue-900/10 blur-3xl" />
      <div className="absolute -right-40 bottom-[-180px] h-[520px] w-[520px] rounded-full bg-indigo-900/10 blur-3xl" />
    </div>
  );
}

function FeatureRow({
                      label,
                      hint,
                      emphasize,
                    }: {
  label: string;
  hint?: string;
  emphasize?: boolean;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-zinc-800 bg-zinc-950/60">
        <Check className="h-3.5 w-3.5 text-zinc-200" />
      </span>
      <div className="min-w-0">
        <div
          className={[
            "text-sm",
            emphasize ? "text-zinc-100" : "text-zinc-300",
          ].join(" ")}
        >
          {label}
        </div>
        {hint ? <div className="mt-1 text-xs text-zinc-500">{hint}</div> : null}
      </div>
    </li>
  );
}

function Pill({
                children,
                tone = "default",
              }: {
  children: React.ReactNode;
  tone?: "default" | "blue" | "emerald";
}) {
  const cls =
    tone === "blue"
      ? "border-blue-600/30 bg-blue-600/10 text-blue-200"
      : tone === "emerald"
        ? "border-emerald-600/30 bg-emerald-600/10 text-emerald-200"
        : "border-zinc-800 bg-zinc-900/50 text-zinc-300";

  return (
    <span
      className={[
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs",
        cls,
      ].join(" ")}
    >
      {children}
    </span>
  );
}

export default function PricingPage() {
  const plans: Plan[] = [
    {
      id: "free",
      title: "Free",
      price: "R$ 0",
      priceNote: "forever",
      desc: "Personal use, prototypes, and exploring the platform.",
      ctaLabel: "Start free",
      ctaHref: "/register",
      icon: <Sparkles className="h-5 w-5 text-zinc-200" />,
      features: [
        { label: "1 workspace", emphasize: true },
        { label: "Projects + tasks (core)", hint: "List + board + drawer." },
        { label: "Basic members", hint: "Single owner, simple sharing." },
        { label: "Community support", hint: "Best effort via public channels." },
      ],
      fineprint: "Perfect to validate your workflow before going team-mode.",
    },
    {
      id: "pro",
      title: "Pro",
      price: "R$ 39",
      priceNote: "per user / month",
      desc: "For teams that need collaboration, control, and auditability.",
      highlight: true,
      badge: "Most popular",
      ctaLabel: "Upgrade to Pro",
      ctaHref: "/register",
      icon: <Zap className="h-5 w-5 text-blue-200" />,
      features: [
        { label: "Unlimited workspaces", emphasize: true },
        { label: "Members & roles (RBAC)", hint: "Roles, permissions, invites." },
        { label: "Audit log (event trail)", hint: "Who did what, when, where." },
        { label: "Priority support", hint: "Fast response on weekdays." },
      ],
      fineprint:
        "Best balance: looks small, behaves like a serious enterprise app.",
    },
    {
      id: "enterprise",
      title: "Enterprise",
      price: "Talk to us",
      priceNote: "custom",
      desc: "Compliance, scale, and advanced security requirements.",
      ctaLabel: "Contact sales",
      ctaHref: "/register",
      icon: <Building2 className="h-5 w-5 text-emerald-200" />,
      features: [
        {
          label: "Advanced security roadmap",
          hint: "SAML/SSO, device policies, SCIM, advanced 2FA options.",
          emphasize: true,
        },
        { label: "Custom requirements", hint: "Tailored workflows & integrations." },
        { label: "Dedicated support", hint: "SLA-backed support + onboarding." },
        { label: "Compliance story", hint: "Audit, retention, and governance." },
      ],
      fineprint:
        "For orgs where checkboxes matter (and they always do, eventually).",
    },
  ];

  return (
    <MarketingLayout active="pricing">
      <div className="relative py-14">
        {/* High-end background layer */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <Glow />
          <DotGrid />
        </div>

        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <Pill>
              <CreditCard className="h-4 w-4" />
              Pricing
            </Pill>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-100 sm:text-4xl">
              Pricing that scales from{" "}
              <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                solo
              </span>{" "}
              to{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-sky-200 bg-clip-text text-transparent">
                enterprise
              </span>
              .
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              Start free, upgrade when your team needs more control.
              <span className="text-zinc-500">
                {" "}
                Prices and features are placeholders — the UI is not.{" "}
              </span>
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Pill tone="blue">
                <ShieldCheck className="h-4 w-4" />
                Security-first defaults
              </Pill>
              <Pill tone="emerald">
                <Stars className="h-4 w-4" />
                Premium UX states
              </Pill>
              <Pill>
                <HelpCircle className="h-4 w-4" />
                Upgrade anytime
              </Pill>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              asChild
              variant="outline"
              className="rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
            >
              <Link href="/">Back</Link>
            </Button>

            <Button asChild className="rounded-2xl gap-2">
              <Link href="/register">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Plans */}
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {plans.map((p) => {
            const highlight = !!p.highlight;

            return (
              <Card
                key={p.id}
                className={[
                  "relative overflow-hidden rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur",
                  highlight
                    ? "border-blue-600/35 shadow-[0_0_0_1px_rgba(37,99,235,0.12),0_30px_80px_rgba(0,0,0,0.55)]"
                    : "shadow-[0_20px_60px_rgba(0,0,0,0.45)]",
                ].join(" ")}
              >
                {/* Top glow / highlight */}
                {highlight ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-blue-600/20 to-transparent"
                  />
                ) : null}

                <CardHeader className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="inline-flex items-center gap-2">
                      <span
                        className={[
                          "inline-flex h-10 w-10 items-center justify-center rounded-2xl border",
                          highlight
                            ? "border-blue-600/30 bg-blue-600/10"
                            : "border-zinc-800 bg-zinc-950/60",
                        ].join(" ")}
                      >
                        {p.icon}
                      </span>

                      <div>
                        <div className="text-sm font-semibold text-zinc-100">
                          {p.title}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-500">
                          {p.desc}
                        </div>
                      </div>
                    </div>

                    {p.badge ? (
                      <Badge
                        variant="secondary"
                        className={[
                          "rounded-full border px-3 py-1 text-[11px]",
                          highlight
                            ? "border-blue-600/30 bg-blue-600/10 text-blue-200"
                            : "border-zinc-800 bg-zinc-900/50 text-zinc-300",
                        ].join(" ")}
                      >
                        {p.badge}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <div className="text-3xl font-semibold tracking-tight text-zinc-100">
                        {p.price}
                      </div>
                      <div className="mt-1 text-xs text-zinc-500">
                        {p.priceNote ?? ""}
                      </div>
                    </div>

                    <div className="text-right text-xs text-zinc-500">
                      <div className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/70" />
                        Ready today
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-5">
                  <Button
                    asChild
                    className={[
                      "w-full rounded-2xl gap-2",
                      highlight ? "" : "",
                    ].join(" ")}
                    variant={highlight ? "default" : "secondary"}
                  >
                    <Link href={p.ctaHref}>
                      {p.ctaLabel} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>

                  <Separator className="bg-zinc-800" />

                  <ul className="space-y-3">
                    {p.features.map((f) => (
                      <FeatureRow
                        key={f.label}
                        label={f.label}
                        hint={f.hint}
                        emphasize={f.emphasize}
                      />
                    ))}
                  </ul>

                  {p.fineprint ? (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-4 text-xs text-zinc-500">
                      {p.fineprint}
                    </div>
                  ) : null}
                </CardContent>

                {/* Bottom gradient line */}
                <div
                  aria-hidden="true"
                  className={[
                    "pointer-events-none absolute inset-x-6 bottom-0 h-px",
                    highlight
                      ? "bg-gradient-to-r from-blue-600/0 via-blue-600/40 to-blue-600/0"
                      : "bg-gradient-to-r from-zinc-800/0 via-zinc-800/60 to-zinc-800/0",
                  ].join(" ")}
                />
              </Card>
            );
          })}
        </div>

        {/* FAQ-ish strip */}
        <div className="mt-10 rounded-3xl border border-zinc-800 bg-zinc-950/50 p-6 backdrop-blur">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-zinc-100">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Security & billing notes
              </div>
              <p className="text-sm text-zinc-400">
                Placeholder pricing for now. When you’re ready, we can wire real
                billing (Stripe) and enforce plan limits server-side.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                asChild
                variant="outline"
                className="rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
              >
                <Link href="/register">Create account</Link>
              </Button>
              <Button asChild className="rounded-2xl gap-2">
                <Link href="/login">
                  Sign in <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>

        <p className="mt-8 text-xs text-zinc-600">
          Note: prices and features are placeholders for now. Replace when
          you’re ready.
        </p>
      </div>
    </MarketingLayout>
  );
}