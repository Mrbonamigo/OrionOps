// apps/web/src/auth/twofactor-pending.ts
"use client";

/**
 * Pending 2FA state stored in sessionStorage.
 * This allows login to redirect to /2fa/challenge with enough context
 * (email + optional "trust this device" flag).
 */

export type PendingTwoFactor = {
  email: string;
  trustDevice?: boolean;
  createdAt: number;
};

const KEY = "orionops.pendingTwoFactor.v1";

export function setPendingTwoFactor(
  input: Omit<PendingTwoFactor, "createdAt">,
) {
  if (typeof window === "undefined") return;

  const payload: PendingTwoFactor = {
    ...input,
    createdAt: Date.now(),
  };

  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function getPendingTwoFactor(): PendingTwoFactor | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;

    const p = parsed as Partial<PendingTwoFactor>;
    if (!p.email || typeof p.email !== "string") return null;

    return {
      email: p.email,
      trustDevice:
        typeof p.trustDevice === "boolean" ? p.trustDevice : undefined,
      createdAt: typeof p.createdAt === "number" ? p.createdAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function clearPendingTwoFactor() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
