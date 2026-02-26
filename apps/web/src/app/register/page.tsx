// apps/web/src/app/register/page.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

// shadcn/ui
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";

// icons
import {
  Loader2,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Github,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

function GoogleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" {...props}>
      <path d="M44.5 20H24v8.5h11.7C34.1 33.7 29.7 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.2 0 5.9 1.2 8 3.2l6-6C34.2 5.7 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c10.8 0 19.5-7.8 19.5-20 0-1.4-.2-2.7-.5-4z" />
    </svg>
  );
}

type AuthError = { message?: string } | null;

function passwordScore(pw: string) {
  const s = pw.trim();
  if (!s) return 0;

  let score = 0;
  if (s.length >= 8) score += 1;
  if (s.length >= 12) score += 1;
  if (/[A-Z]/.test(s)) score += 1;
  if (/[0-9]/.test(s)) score += 1;
  if (/[^A-Za-z0-9]/.test(s)) score += 1;

  return Math.min(score, 5);
}

function strengthLabel(score: number) {
  if (score <= 1) return "Weak";
  if (score === 2) return "Okay";
  if (score === 3) return "Good";
  if (score === 4) return "Strong";
  return "Very strong";
}

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const [showPassword, setShowPassword] = React.useState(false);
  const [acceptTerms, setAcceptTerms] = React.useState(false);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<AuthError>(null);

  const score = React.useMemo(() => passwordScore(password), [password]);
  const strength = React.useMemo(() => strengthLabel(score), [score]);

  async function onRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const normalizedName = name.trim();
    const normalizedEmail = email.trim();

    if (!acceptTerms) {
      setError({ message: "You must accept the Terms and Privacy Policy." });
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await authClient.signUp.email({
        name: normalizedName,
        email: normalizedEmail,
        password,
      });

      if ((res as any)?.error) {
        setError({
          message: (res as any).error?.message ?? "Unable to register.",
        });
        return;
      }

      // If your server uses autoSignIn: false, change this to "/login".
      router.push("/app");
      router.refresh();
    } catch (err: any) {
      setError({
        message: err?.message ?? "Unable to register. Please try again.",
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

  const canSubmit =
    !isSubmitting &&
    name.trim().length >= 2 &&
    email.trim().length >= 5 &&
    password.trim().length >= 8 &&
    acceptTerms;

  return (
    <div className="relative min-h-screen overflow-hidden bg-black">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[-200px] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-zinc-800/20 blur-3xl" />
        <div className="absolute bottom-[-220px] right-[-220px] h-[520px] w-[520px] rounded-full bg-zinc-700/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_55%)]" />
      </div>

      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-[1fr_420px]">
        {/* Left: value props */}
        <div className="hidden lg:block">
          <div className="inline-flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 px-4 py-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-sm text-zinc-300">OrionOps</span>
            <span className="text-xs text-zinc-500">· Create account</span>
          </div>

          <h1 className="mt-6 max-w-xl text-4xl font-semibold tracking-tight text-zinc-100">
            Start building with{" "}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
              enterprise defaults.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300">
            Secure identity, multi-tenant workspaces, audit trails — the
            “grown-up app” stuff is first-class.
          </p>

          <div className="mt-8 grid gap-3">
            {[
              {
                icon: <ShieldCheck className="h-5 w-5 text-emerald-300" />,
                title: "Security-first",
                desc: "2FA ready, RBAC-aware routes, and consistent error handling.",
              },
              {
                icon: <Sparkles className="h-5 w-5 text-blue-300" />,
                title: "Premium UI system",
                desc: "shadcn/ui + Tailwind with clean states and polished layouts.",
              },
              {
                icon: <CheckCircle2 className="h-5 w-5 text-indigo-300" />,
                title: "Product-ready",
                desc: "Workspaces, projects, tasks and the scaffolding for “big app” feel.",
              },
            ].map((x) => (
              <div
                key={x.title}
                className="flex items-start gap-3 rounded-3xl border border-zinc-800 bg-zinc-950/60 p-5 backdrop-blur"
              >
                <div className="mt-0.5">{x.icon}</div>
                <div>
                  <div className="text-sm font-medium text-zinc-100">
                    {x.title}
                  </div>
                  <div className="mt-1 text-sm text-zinc-400">{x.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-8 text-xs text-zinc-600">
            Already have an account? Sign in and continue.
          </p>
        </div>

        {/* Right: Register card */}
        <div className="w-full max-w-md justify-self-center lg:justify-self-end">
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto inline-flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 px-4 py-2">
              <div className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-sm text-zinc-300">OrionOps</span>
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-100">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Register to start building inside a workspace.
            </p>
          </div>

          <Card className="rounded-3xl border-zinc-800 bg-zinc-950/60 shadow-2xl shadow-black/60 backdrop-blur">
            <CardHeader className="space-y-1 pb-4">
              <p className="text-sm font-medium text-zinc-200">Sign up</p>
            </CardHeader>

            <CardContent className="space-y-5">
              {error?.message ? (
                <Alert className="border-zinc-800 bg-zinc-900/40">
                  <AlertDescription className="text-sm text-zinc-200">
                    {error.message}
                  </AlertDescription>
                </Alert>
              ) : null}

              {/* Social first */}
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

              <div className="relative py-2">
                <Separator className="bg-zinc-800" />
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-[11px] leading-none text-zinc-500">
                  OR
                </span>
              </div>

              {/* Email sign up */}
              <form onSubmit={onRegister} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-zinc-200">
                    Name
                  </Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      className="h-11 rounded-2xl border-zinc-800 bg-zinc-950 pl-12 text-zinc-100 placeholder:text-zinc-600"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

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
                      autoComplete="new-password"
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

                  {/* Strength meter (simple but effective) */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex w-full gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div
                          key={i}
                          className={[
                            "h-1.5 flex-1 rounded-full border border-zinc-800",
                            i < score ? "bg-zinc-200/70" : "bg-zinc-950",
                          ].join(" ")}
                        />
                      ))}
                    </div>
                    <span className="shrink-0 text-xs text-zinc-500">
                      {strength}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-500">
                    Minimum 8 characters. Use letters, numbers, and symbols for
                    stronger passwords.
                  </p>
                </div>

                {/* Terms */}
                <div className="flex items-start gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/40 p-3">
                  <Checkbox
                    id="terms"
                    checked={acceptTerms}
                    onCheckedChange={(v) => setAcceptTerms(v === true)}
                    disabled={isSubmitting}
                  />
                  <div className="min-w-0">
                    <Label
                      htmlFor="terms"
                      className="cursor-pointer text-sm text-zinc-200"
                    >
                      I agree to the Terms and Privacy Policy
                    </Label>
                    <p className="mt-1 text-xs text-zinc-500">
                      Read{" "}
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
                  </div>
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full rounded-2xl"
                  disabled={!canSubmit}
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating...
                    </span>
                  ) : (
                    "Create account"
                  )}
                </Button>

                <div className="text-center">
                  <Link
                    href="/login"
                    className="text-xs text-zinc-500 hover:text-zinc-300"
                  >
                    Already have an account? Sign in
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>

          <p className="mt-6 text-center text-xs text-zinc-600">
            You can enable 2FA later in Security Settings.
          </p>
        </div>
      </div>
    </div>
  );
}
