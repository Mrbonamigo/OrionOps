// apps/web/src/app/login/page.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { setPendingTwoFactor } from "@/auth/twofactor-pending";

// shadcn/ui
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";

// icons
import {
  Loader2,
  Lock,
  Mail,
  Github,
  Eye,
  EyeOff,
  ShieldCheck,
  Fingerprint,
} from "lucide-react";

function GoogleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" {...props}>
      <path d="M44.5 20H24v8.5h11.7C34.1 33.7 29.7 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.2 0 5.9 1.2 8 3.2l6-6C34.2 5.7 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c10.8 0 19.5-7.8 19.5-20 0-1.4-.2-2.7-.5-4z" />
    </svg>
  );
}

type AuthError = { message?: string } | null;

function extractAuthData(x: any) {
  return x?.data ?? x;
}

function isTwoFactorRequired(x: any): boolean {
  const data = extractAuthData(x);
  return data?.twoFactorRedirect === true;
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const [showPassword, setShowPassword] = React.useState(false);
  const [trustDevice, setTrustDevice] = React.useState(true);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<AuthError>(null);

  async function onEmailPasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const normalizedEmail = email.trim();

    try {
      const res = await authClient.signIn.email({
        email: normalizedEmail,
        password,
      });

      const maybeError = (res as any)?.error;
      if (maybeError) {
        if (isTwoFactorRequired(res)) {
          setPendingTwoFactor({ email: normalizedEmail, trustDevice });
          router.push("/2fa/challenge");
          return;
        }

        setError({
          message:
            maybeError?.message ?? "Unable to sign in. Please try again.",
        });
        return;
      }

      if (isTwoFactorRequired(res)) {
        setPendingTwoFactor({ email: normalizedEmail, trustDevice });
        router.push("/2fa/challenge");
        return;
      }

      router.push("/app");
      router.refresh();
    } catch (err: any) {
      if (isTwoFactorRequired(err)) {
        setPendingTwoFactor({ email: normalizedEmail, trustDevice });
        router.push("/2fa/challenge");
        return;
      }

      setError({
        message: err?.message ?? "Unable to sign in. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onSocial(provider: "google" | "github") {
    setError(null);
    setIsSubmitting(true);

    try {
      await authClient.signIn.social({ provider });
    } catch (err: any) {
      setError({
        message: err?.message ?? `Unable to continue with ${provider}.`,
      });
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-black">
      {/* Subtle premium background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[-200px] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-zinc-800/20 blur-3xl" />
        <div className="absolute bottom-[-220px] right-[-220px] h-[520px] w-[520px] rounded-full bg-zinc-700/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_55%)]" />
      </div>

      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-[1fr_420px]">
        {/* Left: “enterprise brochure” */}
        <div className="hidden lg:block">
          <div className="inline-flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 px-4 py-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-sm text-zinc-300">OrionOps</span>
            <span className="text-xs text-zinc-500">· Secure access</span>
          </div>

          <h1 className="mt-6 max-w-xl text-4xl font-semibold tracking-tight text-zinc-100">
            Sign in to your workspace —{" "}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
              with real security.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300">
            Multi-tenant, RBAC, audit trails and 2FA flows. The boring parts are
            handled — so teams can ship.
          </p>

          <div className="mt-8 grid gap-3">
            <div className="flex items-start gap-3 rounded-3xl border border-zinc-800 bg-zinc-950/60 p-5 backdrop-blur">
              <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-300" />
              <div>
                <div className="text-sm font-medium text-zinc-100">
                  Enterprise-grade auth
                </div>
                <div className="mt-1 text-sm text-zinc-400">
                  Email/password + OAuth + 2FA challenge flow (TOTP).
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-3xl border border-zinc-800 bg-zinc-950/60 p-5 backdrop-blur">
              <Fingerprint className="mt-0.5 h-5 w-5 text-blue-300" />
              <div>
                <div className="text-sm font-medium text-zinc-100">
                  Trust device option
                </div>
                <div className="mt-1 text-sm text-zinc-400">
                  Reduce friction for verified devices (when 2FA is enabled).
                </div>
              </div>
            </div>
          </div>

          <p className="mt-8 text-xs text-zinc-600">
            Tip: press Ctrl/⌘ + K in the app for the command palette.
          </p>
        </div>

        {/* Right: Login card */}
        <div className="w-full max-w-md justify-self-center lg:justify-self-end">
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto inline-flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 px-4 py-2">
              <div className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-sm text-zinc-300">OrionOps</span>
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-100">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Sign in to continue to your workspace.
            </p>
          </div>

          <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 shadow-2xl shadow-black/60 backdrop-blur">
            <CardHeader className="space-y-1 pb-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-zinc-200">Sign in</p>
                <div className="inline-flex items-center gap-2 text-xs text-zinc-500">
                  <Lock className="h-3.5 w-3.5" />
                  Secure session
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              {error?.message ? (
                <Alert className="border-zinc-800 bg-zinc-900/40">
                  <AlertDescription className="text-sm text-zinc-200">
                    {error.message}
                  </AlertDescription>
                </Alert>
              ) : null}

              {/* Email / Password */}
              <form onSubmit={onEmailPasswordLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-zinc-200">
                    Email
                  </Label>

                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <Input
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      autoComplete="email"
                      className="h-11 rounded-2xl border-zinc-800 bg-zinc-950 pl-12 text-zinc-100 placeholder:text-zinc-600"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-zinc-200">
                    Password
                  </Label>

                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <Input
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      className="h-11 rounded-2xl border-zinc-800 bg-zinc-950 pl-12 pr-12 text-zinc-100 placeholder:text-zinc-600"
                      disabled={isSubmitting}
                    />
                    <button
                      type="button"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-2 text-zinc-500 hover:text-zinc-200"
                      disabled={isSubmitting}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Trust device (only affects 2FA redirect flow) */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-3">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="trustDevice"
                      checked={trustDevice}
                      onCheckedChange={(v) => setTrustDevice(v === true)}
                      disabled={isSubmitting}
                    />
                    <div className="min-w-0">
                      <Label
                        htmlFor="trustDevice"
                        className="cursor-pointer text-sm text-zinc-200"
                      >
                        Trust this device
                      </Label>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        If 2FA is enabled, reduce prompts on this device.
                      </p>
                    </div>
                  </div>

                  <span className="text-[11px] text-zinc-600">2FA</span>
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full rounded-2xl"
                  disabled={isSubmitting || !email.trim() || !password.trim()}
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </span>
                  ) : (
                    "Continue with Email"
                  )}
                </Button>

                <div className="flex items-center justify-between">
                  <Link
                    href="/forgot-password"
                    className="text-xs text-zinc-500 hover:text-zinc-300"
                  >
                    Forgot password?
                  </Link>
                  <Link
                    href="/register"
                    className="text-xs text-zinc-500 hover:text-zinc-300"
                  >
                    Create account
                  </Link>
                </div>
              </form>

              {/* OR */}
              <div className="relative py-2">
                <Separator className="bg-zinc-800" />
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-[11px] leading-none text-zinc-500">
                  OR
                </span>
              </div>

              {/* Social */}
              <div className="grid gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                  onClick={() => onSocial("google")}
                  disabled={isSubmitting}
                >
                  <GoogleIcon className="mr-2 h-4 w-4 fill-current text-zinc-100" />
                  Continue with Google
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full rounded-2xl border-zinc-800 bg-zinc-950 text-zinc-100 hover:bg-zinc-900"
                  onClick={() => onSocial("github")}
                  disabled={isSubmitting}
                >
                  <Github className="mr-2 h-4 w-4" />
                  Continue with GitHub
                </Button>
              </div>

              <p className="pt-2 text-center text-xs text-zinc-500">
                By continuing, you agree to our{" "}
                <Link
                  href="/legal/terms"
                  className="text-zinc-300 hover:underline"
                >
                  Terms
                </Link>{" "}
                and{" "}
                <Link
                  href="/legal/privacy"
                  className="text-zinc-300 hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </CardContent>
          </Card>

          <p className="mt-6 text-center text-xs text-zinc-600">
            Tip: Use a password manager. Your future self will thank you.
          </p>
        </div>
      </div>
    </div>
  );
}
