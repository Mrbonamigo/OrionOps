import Link from "next/link";

import { MarketingLayout } from "@/components/marketing/marketing-layout";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function PricingPage() {
  return (
    <MarketingLayout active="pricing">
      <div className="py-14">
        <Badge
          variant="secondary"
          className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
        >
          Pricing
        </Badge>

        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              Simple pricing
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-300">
              Start free. Upgrade when your team needs more control.
              (Placeholders for now.)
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

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Free",
              price: "R$ 0",
              desc: "Personal use and prototypes.",
            },
            {
              title: "Pro",
              price: "R$ 39",
              desc: "Teams that need collaboration.",
            },
            {
              title: "Enterprise",
              price: "Talk to us",
              desc: "Compliance, scale, custom needs.",
            },
          ].map((p) => (
            <Card
              key={p.title}
              className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur"
            >
              <CardHeader>
                <CardTitle className="text-zinc-100">{p.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold">{p.price}</p>
                <p className="mt-2 text-sm text-zinc-300">{p.desc}</p>

                <Button asChild className="mt-6 w-full rounded-2xl">
                  <Link href="/register">Choose {p.title}</Link>
                </Button>

                <ul className="mt-6 space-y-2 text-sm text-zinc-300">
                  {p.title === "Free" ? (
                    <>
                      <li>• 1 workspace</li>
                      <li>• Basic tasks</li>
                      <li>• Community support</li>
                    </>
                  ) : p.title === "Pro" ? (
                    <>
                      <li>• Unlimited workspaces</li>
                      <li>• Members & roles</li>
                      <li>• Audit log</li>
                    </>
                  ) : (
                    <>
                      <li>• Advanced security roadmap</li>
                      <li>• Custom requirements</li>
                      <li>• Dedicated support</li>
                    </>
                  )}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        <p className="mt-10 text-xs text-zinc-600">
          Note: prices and features are placeholders for now. Replace when
          you’re ready.
        </p>
      </div>
    </MarketingLayout>
  );
}
