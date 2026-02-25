"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

// shadcn/ui
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// icons
import { Loader2, ShieldOff, Lock } from "lucide-react";

type UiError = { message?: string } | null;

export function DisableTwoFactorCard(props: { isEnabled: boolean }) {
  const router = useRouter();

  const [open, setOpen] = React.useState(false);
  const [password, setPassword] = React.useState("");

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<UiError>(null);

  // If the parent refreshes and 2FA becomes disabled, ensure the dialog is closed.
  React.useEffect(() => {
    if (!props.isEnabled) {
      setOpen(false);
      setPassword("");
      setError(null);
      setIsSubmitting(false);
    }
  }, [props.isEnabled]);

  async function onDisable() {
    setError(null);
    setIsSubmitting(true);

    try {
      // Better Auth 2FA: disabling requires the user's password.
      const res = await authClient.twoFactor.disable({ password });

      if ((res as any)?.error) {
        setError({
          message: (res as any).error?.message ?? "Unable to disable 2FA.",
        });
        return;
      }

      // Close dialog + refresh page state.
      setOpen(false);
      setPassword("");
      router.refresh();
    } catch (err: any) {
      setError({ message: err?.message ?? "Unable to disable 2FA." });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 shadow-2xl shadow-black/40 backdrop-blur">
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-zinc-200">
              Two-factor authentication
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              Add an extra layer of security to your account.
            </p>
          </div>

          <div
            className={[
              "rounded-full border px-3 py-1 text-xs",
              props.isEnabled
                ? "border-emerald-900/40 bg-emerald-950/30 text-emerald-200"
                : "border-zinc-800 bg-zinc-900/40 text-zinc-300",
            ].join(" ")}
          >
            {props.isEnabled ? "Enabled" : "Disabled"}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!props.isEnabled ? (
          <Alert className="border-zinc-800 bg-zinc-900/40">
            <AlertDescription className="text-sm text-zinc-200">
              Two-factor authentication is already disabled.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="border-zinc-800 bg-zinc-900/40">
            <AlertDescription className="text-sm text-zinc-200">
              Disabling 2FA requires your password to confirm it’s really you.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="destructive"
            className="h-10 rounded-2xl"
            disabled={!props.isEnabled}
            onClick={() => {
              setError(null);
              setPassword("");
              setOpen(true);
            }}
          >
            <ShieldOff className="mr-2 h-4 w-4" />
            Disable 2FA
          </Button>

          <p className="text-xs text-zinc-500">
            Tip: For OAuth-only users without a password, you may need a “set
            password” flow first.
          </p>
        </div>

        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) setError(null);
          }}
        >
          <DialogContent className="rounded-3xl border-zinc-800 bg-zinc-950 text-zinc-100">
            <DialogHeader>
              <DialogTitle className="text-zinc-100">Disable 2FA</DialogTitle>
              <DialogDescription className="text-zinc-400">
                Enter your password to confirm.
              </DialogDescription>
            </DialogHeader>

            {error?.message ? (
              <Alert className="border-zinc-800 bg-zinc-900/40">
                <AlertDescription className="text-sm text-zinc-200">
                  {error.message}
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="disable-2fa-password" className="text-zinc-200">
                Password
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <Input
                  id="disable-2fa-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  autoComplete="current-password"
                  className="h-11 rounded-2xl border-zinc-800 bg-zinc-950 pl-12 text-zinc-100 placeholder:text-zinc-600"
                  placeholder="••••••••"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                onClick={() => setOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="destructive"
                className="h-10 rounded-2xl"
                onClick={onDisable}
                disabled={isSubmitting || password.trim().length < 1}
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Disabling...
                  </span>
                ) : (
                  "Confirm disable"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
