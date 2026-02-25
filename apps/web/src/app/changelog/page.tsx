"use client";

import Link from "next/link";
import * as React from "react";

import { MarketingLayout } from "@/components/marketing/marketing-layout";

import {
  CHANGELOG,
  ChangelogTag,
  changelogSlugFromVersion,
} from "@/lib/changelog";

// shadcn/ui
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

// icons
import { Check, Copy, Filter, Link as LinkIcon } from "lucide-react";

function TagBadge({ tag }: { tag: ChangelogTag }) {
  const cls =
    tag === "New"
      ? "border-emerald-900/40 bg-emerald-950/30 text-emerald-200"
      : tag === "Fix"
        ? "border-amber-900/40 bg-amber-950/30 text-amber-200"
        : "border-zinc-800 bg-zinc-900/40 text-zinc-300";

  return (
    <span className={["rounded-full border px-3 py-1 text-xs", cls].join(" ")}>
      {tag}
    </span>
  );
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export default function ChangelogPage() {
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<ChangelogTag | "All">("All");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();

    return CHANGELOG.filter((e) => {
      const matchQuery =
        q.length === 0 ||
        e.version.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q) ||
        e.items.some((it) => it.text.toLowerCase().includes(q));

      const matchFilter =
        filter === "All" ? true : e.items.some((it) => it.tag === filter);

      return matchQuery && matchFilter;
    });
  }, [query, filter]);

  return (
    <MarketingLayout active="changelog">
      <div className="py-14">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <Badge
              variant="secondary"
              className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
            >
              Changelog
            </Badge>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight">
              Product updates
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-zinc-300">
              A running log of improvements, fixes, and new features.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* RSS / Atom */}
            <div className="flex gap-2">
              <Button
                asChild
                type="button"
                variant="outline"
                className="h-10 rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
              >
                <Link href="/changelog/rss.xml">RSS</Link>
              </Button>

              <Button
                asChild
                type="button"
                variant="outline"
                className="h-10 rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
              >
                <Link href="/changelog/atom.xml">Atom</Link>
              </Button>
            </div>

            {/* Search */}
            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search releases..."
                className="h-10 w-full rounded-2xl border-zinc-800 bg-zinc-950 pl-10 text-zinc-100 placeholder:text-zinc-600 sm:w-[260px]"
              />
            </div>

            {/* Filters */}
            <div className="flex gap-2">
              {(["All", "New", "Improved", "Fix"] as const).map((t) => (
                <Button
                  key={t}
                  type="button"
                  variant={filter === t ? "default" : "outline"}
                  className={[
                    "h-10 rounded-2xl",
                    filter === t
                      ? ""
                      : "border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900",
                  ].join(" ")}
                  onClick={() => setFilter(t)}
                >
                  {t}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-6 space-y-3">
              <div className="rounded-3xl border border-zinc-800 bg-zinc-950/60 p-4 backdrop-blur">
                <p className="text-xs font-medium text-zinc-300">Releases</p>
                <div className="mt-3 space-y-1">
                  {CHANGELOG.map((e) => {
                    const id = changelogSlugFromVersion(e.version);
                    return (
                      <a
                        key={e.version}
                        href={`#${id}`}
                        className="block rounded-2xl px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-900/40 hover:text-zinc-100"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono">{e.version}</span>
                          <span className="text-xs text-zinc-500">
                            {e.date}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-zinc-400">
                          {e.title}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-zinc-800 bg-zinc-950/60 p-4 backdrop-blur">
                <p className="text-xs text-zinc-400">
                  Tip: Share a release using its permalink.
                </p>
              </div>
            </div>
          </aside>

          {/* Feed */}
          <section className="space-y-4">
            {filtered.length === 0 ? (
              <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
                <CardContent className="p-6 text-sm text-zinc-300">
                  No releases matched your search.
                </CardContent>
              </Card>
            ) : (
              filtered.map((e) => {
                const id = changelogSlugFromVersion(e.version);

                return (
                  <Card
                    key={e.version}
                    id={id}
                    className="scroll-mt-24 rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur"
                  >
                    <CardHeader className="space-y-2">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                          <CardTitle className="text-zinc-100">
                            {e.title}
                          </CardTitle>
                          {e.tag ? <TagBadge tag={e.tag} /> : null}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <span className="font-mono text-zinc-300">
                            {e.version}
                          </span>
                          <span>·</span>
                          <span>{e.date}</span>

                          <Button
                            type="button"
                            variant="outline"
                            className="ml-2 h-8 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                            onClick={async () => {
                              const url = `${window.location.origin}/changelog#${id}`;
                              const ok = await copyText(url);
                              if (!ok) return;

                              setCopiedId(id);
                              window.history.replaceState(null, "", `#${id}`);
                              setTimeout(() => setCopiedId(null), 1200);
                            }}
                          >
                            {copiedId === id ? (
                              <>
                                <Check className="mr-2 h-3.5 w-3.5" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="mr-2 h-3.5 w-3.5" />
                                Copy link
                              </>
                            )}
                          </Button>

                          <a
                            href={`#${id}`}
                            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-zinc-100 hover:bg-zinc-900"
                            aria-label="Permalink"
                          >
                            <LinkIcon className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent>
                      <ul className="space-y-2">
                        {e.items.map((it, idx) => (
                          <li
                            key={`${e.version}-${idx}`}
                            className="flex items-start gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-3"
                          >
                            <div className="mt-0.5 shrink-0">
                              <TagBadge tag={it.tag} />
                            </div>
                            <p className="text-sm text-zinc-200">{it.text}</p>
                          </li>
                        ))}
                      </ul>

                      <p className="mt-4 text-xs text-zinc-600">
                        Note: entries are curated manually for now. Later we can
                        generate them from Git tags.
                      </p>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </section>
        </div>
      </div>
    </MarketingLayout>
  );
}
