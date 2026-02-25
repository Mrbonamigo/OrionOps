"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { DisableTwoFactorCard } from "./_components/disable-two-factor-card";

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
import { Loader2, ShieldCheck, Copy, Lock, KeyRound } from "lucide-react";

type UiError = { message?: string } | null;

type EnableResult = {
  totpURI?: string;
  backupCodes?: string[];
};

export default function SecuritySettingsPage() {
  const router = useRouter();

  const {
    data: session,
    isPending,
    error: sessionError,
    refetch,
  } = authClient.useSession();

  const isTwoFactorEnabled = Boolean(session?.user?.twoFactorEnabled);

  const [enableOpen, setEnableOpen] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [totpCode, setTotpCode] = React.useState("");

  const [enableData, setEnableData] = React.useState<EnableResult | null>(null);
  const [isEnabling, setIsEnabling] = React.useState(false);
  const [isVerifying, setIsVerifying] = React.useState(false);
  const [error, setError] = React.useState<UiError>(null);

  React.useEffect(() => {
    if (isTwoFactorEnabled) {
      setEnableOpen(false);
      setPassword("");
      setTotpCode("");
      setEnableData(null);
      setError(null);
      setIsEnabling(false);
      setIsVerifying(false);
    }
  }, [isTwoFactorEnabled]);

  async function onEnable() {
    setError(null);
    setIsEnabling(true);

    try {
      const res = await authClient.twoFactor.enable({ password });

      if ((res as any)?.error) {
        setError({
          message: (res as any).error?.message ?? "Unable to enable 2FA.",
        });
        return;
      }

      const data = (res as any)?.data ?? res;
      setEnableData({
        totpURI: data?.totpURI,
        backupCodes: data?.backupCodes,
      });
    } catch (err: any) {
      setError({ message: err?.message ?? "Unable to enable 2FA." });
    } finally {
      setIsEnabling(false);
    }
  }

  async function onVerifyTotp() {
    setError(null);
    setIsVerifying(true);

    try {
      const res = await authClient.twoFactor.verifyTotp({
        code: totpCode.trim(),
        trustDevice: true,
      });

      if ((res as any)?.error) {
        setError({
          message:
            (res as any).error?.message ?? "Invalid code. Please try again.",
        });
        return;
      }

      await refetch?.();
      router.refresh();
    } catch (err: any) {
      setError({ message: err?.message ?? "Unable to verify code." });
    } finally {
      setIsVerifying(false);
    }
  }

  async function copyToClipboard(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard errors (e.g., insecure context).
    }
  }

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
        <p className="text-sm text-zinc-400">Security</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">
          Account security
        </h1>
        <p className="mt-2 text-sm text-zinc-300">
          Manage two-factor authentication and sensitive account settings.
        </p>
      </header>

      {sessionError ? (
        <Alert className="border-zinc-800 bg-zinc-900/40">
          <AlertDescription className="text-sm text-zinc-200">
            {sessionError?.message ?? "Failed to load session."}
          </AlertDescription>
        </Alert>
      ) : null}

      {isPending ? (
        <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60">
          <CardContent className="flex items-center gap-2 p-6 text-sm text-zinc-300">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading security settings...
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Enable 2FA */}
          <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 shadow-2xl shadow-black/40 backdrop-blur">
            <CardHeader className="space-y-1">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    Two-factor authentication
                  </p>
                  <p className="mt-1 text-sm text-zinc-400">
                    Use an authenticator app for time-based codes (TOTP).
                  </p>
                </div>

                <div
                  className={[
                    "rounded-full border px-3 py-1 text-xs",
                    isTwoFactorEnabled
                      ? "border-emerald-900/40 bg-emerald-950/30 text-emerald-200"
                      : "border-zinc-800 bg-zinc-900/40 text-zinc-300",
                  ].join(" ")}
                >
                  {isTwoFactorEnabled ? "Enabled" : "Disabled"}
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {!isTwoFactorEnabled ? (
                <Alert className="border-zinc-800 bg-zinc-900/40">
                  <AlertDescription className="text-sm text-zinc-200">
                    Enabling 2FA requires your password, then you must verify a
                    code.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert className="border-zinc-800 bg-zinc-900/40">
                  <AlertDescription className="text-sm text-zinc-200">
                    2FA is enabled. You’ll be prompted for a second factor on
                    sign-in.
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  className="h-10 rounded-2xl"
                  disabled={isTwoFactorEnabled}
                  onClick={() => {
                    setError(null);
                    setEnableData(null);
                    setPassword("");
                    setTotpCode("");
                    setEnableOpen(true);
                  }}
                >
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Enable 2FA
                </Button>

                <p className="text-xs text-zinc-500">
                  Note: Social-only accounts may not have a password for this
                  flow.
                </p>
              </div>

              <Dialog
                open={enableOpen}
                onOpenChange={(next) => {
                  setEnableOpen(next);
                  if (next) setError(null);
                }}
              >
                <DialogContent className="rounded-3xl border-zinc-800 bg-zinc-950 text-zinc-100">
                  <DialogHeader>
                    <DialogTitle className="text-zinc-100">
                      Enable 2FA
                    </DialogTitle>
                    <DialogDescription className="text-zinc-400">
                      Step 1: confirm your password. Step 2: verify a TOTP code.
                    </DialogDescription>
                  </DialogHeader>

                  {error?.message ? (
                    <Alert className="border-zinc-800 bg-zinc-900/40">
                      <AlertDescription className="text-sm text-zinc-200">
                        {error.message}
                      </AlertDescription>
                    </Alert>
                  ) : null}

                  {/* Step 1 */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="enable-2fa-password"
                      className="text-zinc-200"
                    >
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <Input
                        id="enable-2fa-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        type="password"
                        autoComplete="current-password"
                        className="h-11 rounded-2xl border-zinc-800 bg-zinc-950 pl-12 text-zinc-100 placeholder:text-zinc-600"
                        placeholder="••••••••"
                        disabled={isEnabling || Boolean(enableData)}
                      />
                    </div>

                    <Button
                      type="button"
                      className="h-10 w-full rounded-2xl"
                      onClick={onEnable}
                      disabled={
                        isEnabling ||
                        password.trim().length < 1 ||
                        Boolean(enableData)
                      }
                    >
                      {isEnabling ? (
                        <span className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Enabling...
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <KeyRound className="h-4 w-4" />
                          Generate setup
                        </span>
                      )}
                    </Button>
                  </div>

                  {/* Step 2 */}
                  {enableData?.totpURI ? (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-medium text-zinc-200">
                            TOTP URI
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-8 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                            onClick={() => copyToClipboard(enableData.totpURI!)}
                          >
                            <Copy className="mr-2 h-3.5 w-3.5" />
                            Copy
                          </Button>
                        </div>
                        <p className="mt-2 break-all font-mono text-xs text-zinc-300">
                          {enableData.totpURI}
                        </p>
                        <p className="mt-2 text-xs text-zinc-500">
                          Paste this into an authenticator app.
                        </p>
                      </div>

                      {enableData.backupCodes?.length ? (
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-medium text-zinc-200">
                              Backup codes
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              className="h-8 rounded-xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                              onClick={() =>
                                copyToClipboard(
                                  enableData.backupCodes!.join("\n"),
                                )
                              }
                            >
                              <Copy className="mr-2 h-3.5 w-3.5" />
                              Copy
                            </Button>
                          </div>
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            {enableData.backupCodes.map((c) => (
                              <code
                                key={c}
                                className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-2 py-1 text-xs text-zinc-200"
                              >
                                {c}
                              </code>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <div className="space-y-2">
                        <Label
                          htmlFor="verify-2fa-code"
                          className="text-zinc-200"
                        >
                          Verification code
                        </Label>
                        <Input
                          id="verify-2fa-code"
                          value={totpCode}
                          onChange={(e) => setTotpCode(e.target.value)}
                          inputMode="numeric"
                          className="h-11 rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-600"
                          placeholder="123456"
                          disabled={isVerifying}
                        />

                        <Button
                          type="button"
                          className="h-10 w-full rounded-2xl"
                          onClick={onVerifyTotp}
                          disabled={isVerifying || totpCode.trim().length < 6}
                        >
                          {isVerifying ? (
                            <span className="inline-flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Verifying...
                            </span>
                          ) : (
                            "Verify and finish"
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  <DialogFooter className="gap-2 sm:gap-0">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                      onClick={() => setEnableOpen(false)}
                      disabled={isEnabling || isVerifying}
                    >
                      Close
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          {/* Disable */}
          <DisableTwoFactorCard isEnabled={isTwoFactorEnabled} />
        </>
      )}
    </div>
  );
}
