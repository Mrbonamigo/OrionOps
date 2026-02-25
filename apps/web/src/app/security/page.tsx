import Link from "next/link";

import { MarketingLayout } from "@/components/marketing/marketing-layout";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SecurityPage() {
  return (
    <MarketingLayout active="security">
      <div className="py-14">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Security</h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-300">
              Built with secure defaults and designed to evolve into enterprise
              requirements.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              asChild
              variant="outline"
              className="rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
            >
              <Link href="/">Back</Link>
            </Button>
            <Button asChild className="rounded-2xl">
              <Link href="/register">Get started</Link>
            </Button>
          </div>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {[
            {
              title: "Two-factor authentication",
              desc: "TOTP-based 2FA with verified enable flow and password re-auth for disable.",
            },
            {
              title: "RBAC guards",
              desc: "Role-based access controls across workspaces.",
            },
            {
              title: "Audit logs",
              desc: "Track who did what, when (foundation for compliance).",
            },
            {
              title: "Session security",
              desc: "Secure sessions with explicit sign-in challenges.",
            },
          ].map((x) => (
            <Card
              key={x.title}
              className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur"
            >
              <CardHeader>
                <CardTitle className="text-zinc-100">{x.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-zinc-300">
                {x.desc}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-10 rounded-3xl border border-zinc-800 bg-zinc-950/60 p-6 backdrop-blur">
          <p className="text-sm font-medium text-zinc-100">Security roadmap</p>
          <p className="mt-2 text-sm text-zinc-300">
            Planned: SSO/SAML, SCIM provisioning, advanced audit retention, and
            enterprise policies.
          </p>
        </div>
      </div>
    </MarketingLayout>
  );
}
