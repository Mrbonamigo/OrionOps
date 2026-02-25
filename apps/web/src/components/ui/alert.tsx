"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

const alertVariants = {
  default:
    "relative w-full rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 text-zinc-100",
  destructive:
    "relative w-full rounded-2xl border border-red-500/50 bg-red-950/30 p-4 text-zinc-100",
};

export type AlertVariant = keyof typeof alertVariants;

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
}

export function Alert({
  className,
  variant = "default",
  ...props
}: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(alertVariants[variant], className)}
      {...props}
    />
  );
}

export function AlertTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h5
      className={cn("mb-1 font-medium leading-none tracking-tight", className)}
      {...props}
    />
  );
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <div
      className={cn("text-sm text-zinc-300 [&_p]:leading-relaxed", className)}
      {...props}
    />
  );
}
