"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("owner@local.dev");
  const [password, setPassword] = useState("12345678");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onLogin() {
    setLoading(true);
    setError(null);

    try {
      await api("/auth/login", {
        method: "POST",
        json: { email, password }, // <-- IMPORTANT: sets Content-Type + JSON body
      });

      router.push("/");
      router.refresh();
    } catch (e: any) {
      setError(e?.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen">
      <div className="mx-auto max-w-md px-6 py-12">
        <Card>
          <CardHeader>
            <CardTitle>Login</CardTitle>
          </CardHeader>

          <CardContent className="space-y-3">
            <div className="space-y-1">
              <div className="text-sm">Email</div>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div className="space-y-1">
              <div className="text-sm">Password</div>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error ? (
              <div className="text-sm text-destructive">{error}</div>
            ) : null}

            <Button onClick={onLogin} disabled={loading} className="w-full">
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
