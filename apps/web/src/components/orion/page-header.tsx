"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

type Metric = {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
};

export function PageHeader({
  eyebrow,
  title,
  description,
  badge,
  metrics,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  metrics?: Metric[];
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-muted/60 bg-background/60 backdrop-blur",
        "p-5 sm:p-6",
        "shadow-[0_1px_0_0_rgba(255,255,255,0.02)_inset]",
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {eyebrow ? (
            <div className="text-xs text-muted-foreground">{eyebrow}</div>
          ) : null}

          <div className="mt-1 flex items-center gap-2 min-w-0">
            <h1 className="text-3xl font-semibold tracking-tight truncate">
              {title}
            </h1>
            {badge ? <div className="shrink-0">{badge}</div> : null}
          </div>

          {description ? (
            <div className="mt-2 text-sm text-muted-foreground">
              {description}
            </div>
          ) : null}

          {metrics && metrics.length > 0 ? (
            <>
              <Separator className="my-4" />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                {metrics.map((m, idx) => (
                  <div
                    key={`${m.label}-${idx}`}
                    className="flex items-center gap-2"
                  >
                    <span>{m.label}:</span>
                    <span className={cn(m.mono && "font-mono text-foreground")}>
                      {m.value}
                    </span>
                    {idx < metrics.length - 1 ? (
                      <span className="text-muted-foreground/50">·</span>
                    ) : null}
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>

        {actions ? (
          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function PageBadge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Badge variant="secondary" className={cn("shrink-0", className)}>
      {children}
    </Badge>
  );
}
