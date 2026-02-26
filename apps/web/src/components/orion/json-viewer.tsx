"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function safeStringify(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function JsonViewer({
  title,
  value,
  className,
}: {
  title: string;
  value: unknown;
  className?: string;
}) {
  const text = React.useMemo(() => safeStringify(value), [value]);
  const [copied, setCopied] = React.useState(false);

  const onCopy = React.useCallback(async () => {
    const ok = await copyToClipboard(text);
    setCopied(ok);
    window.setTimeout(() => setCopied(false), 900);
  }, [text]);

  return (
    <section className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">{title}</div>
          <div className="text-xs text-muted-foreground">
            JSON preview (normalized)
          </div>
        </div>

        <div className="flex items-center gap-2">
          {copied ? (
            <Badge variant="secondary" className="text-xs">
              Copied
            </Badge>
          ) : null}

          <Button type="button" size="sm" variant="secondary" onClick={onCopy}>
            Copy
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-muted/60 bg-background/60 backdrop-blur p-3">
        <pre className="max-h-[320px] overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-foreground/90">
          {text}
        </pre>
      </div>
    </section>
  );
}
