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

// icons
import { Loader2, User, Mail, Lock } from "lucide-react";

type AuthError = { message?: string } | null;

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<AuthError>(null);

  async function onRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const normalizedName = name.trim();
    const normalizedEmail = email.trim();

    try {
      const res = await authClient.signUp.email({
        name: normalizedName,
        email: normalizedEmail,
        password,
      });

      // Better Auth typically returns { data, error }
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

  return (
    <div className="relative min-h-screen overflow-hidden bg-black">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[-200px] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-zinc-800/20 blur-3xl" />
        <div className="absolute bottom-[-220px] right-[-220px] h-[520px] w-[520px] rounded-full bg-zinc-700/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_55%)]" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 px-4 py-2">
              <div className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-sm text-zinc-300">SyncBoard</span>
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-100">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Register to test email/password login and 2FA flows.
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
                      type="password"
                      autoComplete="new-password"
                      className="h-11 rounded-2xl border-zinc-800 bg-zinc-950 pl-12 text-zinc-100 placeholder:text-zinc-600"
                      disabled={isSubmitting}
                    />
                  </div>
                  <p className="text-xs text-zinc-500">Minimum 8 characters.</p>
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full rounded-2xl"
                  disabled={
                    isSubmitting ||
                    !name.trim() ||
                    !email.trim() ||
                    password.trim().length < 8
                  }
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
        </div>
      </div>
    </div>
  );
}
