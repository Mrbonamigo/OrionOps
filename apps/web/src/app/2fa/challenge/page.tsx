"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OtpInput } from "@/components/auth/otp-input";
import { getPendingTwoFactor, clearPendingTwoFactor } from "@/auth/twofactor-pending";
import { authClient } from "@/lib/auth-client";

type Mode = "totp" | "backup";

export default function TwoFactorChallengePage() {
  const router = useRouter();

  const [mode, setMode] = React.useState<Mode>("totp");
  const [email, setEmail] = React.useState<string | undefined>(undefined);

  const [code, setCode] = React.useState("");
  const [backupCode, setBackupCode] = React.useState("");

  const [trustDevice, setTrustDevice] = React.useState(true);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [invalid, setInvalid] = React.useState(false);

  React.useEffect(() => {
    const pending = getPendingTwoFactor();
    if (!pending) {
      router.replace("/login");
      return;
    }
    setEmail(pending.email);
  }, [router]);

  async function submitTotp(value: string) {
    const clean = value.replace(/\D/g, "");
    if (clean.length !== 6) return;

    setIsSubmitting(true);
    setInvalid(false);

    try {
      await authClient.twoFactor.verifyTotp({ code: clean, trustDevice });

      clearPendingTwoFactor();
      router.replace("/app");
      router.refresh();
    } catch {
      setInvalid(true);
      setCode("");
      try {
        navigator.vibrate?.(40);
      } catch {}
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitBackup(value: string) {
    const clean = value.trim();
    if (clean.length < 6) return;

    setIsSubmitting(true);
    setInvalid(false);

    try {
      await authClient.twoFactor.verifyBackupCode({
        code: clean,
        trustDevice,
        disableSession: false,
      });

      clearPendingTwoFactor();
      router.replace("/app");
      router.refresh();
    } catch {
      setInvalid(true);
      setBackupCode("");
      try {
        navigator.vibrate?.(40);
      } catch {}
    } finally {
      setIsSubmitting(false);
    }
  }

  function cancel() {
    clearPendingTwoFactor();
    router.replace("/login");
  }

  const shake = invalid
    ? { x: [0, -6, 6, -4, 4, -2, 2, 0], transition: { duration: 0.28 } }
    : undefined;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-lg items-center px-4 py-10">
      <div className="w-full space-y-6">
        <header className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <p className="text-sm text-zinc-400">Security check</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">
            Two-factor authentication
          </h1>
          <p className="mt-2 text-sm text-zinc-300">
            {email ? (
              <>
                Enter the code for <span className="text-zinc-100">{email}</span>.
              </>
            ) : (
              <>Enter the code from your authenticator app.</>
            )}
          </p>
        </header>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="text-sm text-zinc-300">
              {mode === "totp" ? "Authenticator code" : "Backup code"}
            </div>

            <button
              type="button"
              className="text-sm text-zinc-400 hover:text-zinc-200"
              onClick={() => {
                setInvalid(false);
                setMode((m) => (m === "totp" ? "backup" : "totp"));
                setCode("");
                setBackupCode("");
              }}
              disabled={isSubmitting}
            >
              {mode === "totp" ? "Use backup code" : "Use authenticator code"}
            </button>
          </div>

          <motion.div animate={shake}>
            {mode === "totp" ? (
              <OtpInput
                value={code}
                onChange={(v) => {
                  setCode(v);
                  if (invalid) setInvalid(false);
                }}
                invalid={invalid}
                disabled={isSubmitting}
                autoFocus
                groupSize={3}
                vibrateOnInvalid
                onComplete={(c) => submitTotp(c)}
              />
            ) : (
              <div className="space-y-2">
                <Input
                  value={backupCode}
                  onChange={(e) => {
                    setBackupCode(e.target.value);
                    if (invalid) setInvalid(false);
                  }}
                  placeholder="XXXX-XXXX"
                  className="bg-zinc-950 font-mono"
                  disabled={isSubmitting}
                  autoFocus
                />
                <p className="text-xs text-zinc-400">
                  Use one of your saved backup codes (each code can be used once).
                </p>
              </div>
            )}
          </motion.div>

          {invalid && <p className="mt-3 text-sm text-red-300">Invalid code. Try again.</p>}

          <label className="mt-5 flex items-center gap-3 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={trustDevice}
              onChange={(e) => setTrustDevice(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-700 bg-zinc-950"
              disabled={isSubmitting}
            />
            Trust this device
          </label>

          <div className="mt-6 flex gap-3">
            <Button
              className="flex-1"
              onClick={() => (mode === "totp" ? submitTotp(code) : submitBackup(backupCode))}
              disabled={
                isSubmitting ||
                (mode === "totp"
                  ? code.replace(/\D/g, "").length !== 6
                  : backupCode.trim().length < 6)
              }
            >
              {isSubmitting ? "Verifying..." : "Verify"}
            </Button>

            <Button className="flex-1" variant="secondary" onClick={cancel} disabled={isSubmitting}>
              Cancel
            </Button>
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          Tip: keep the authenticator app open. Codes rotate every ~30 seconds.
        </p>
      </div>
    </div>
  );
}