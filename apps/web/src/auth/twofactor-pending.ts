// apps/web/src/auth/twofactor-pending.ts

export type PendingTwoFactor = {
  // Optional: keep it only if your login flow returns something useful.
  // Better Auth verify calls typically rely on cookies, not a token.
  token?: string;

  // Optional: UI copy
  email?: string;

  createdAt: number;
};

const KEY = "orionops:2fa:pending";
const MAX_AGE_MS = 10 * 60 * 1000; // 10 minutes

export function setPendingTwoFactor(payload: Omit<PendingTwoFactor, "createdAt">) {
  const full: PendingTwoFactor = { ...payload, createdAt: Date.now() };
  sessionStorage.setItem(KEY, JSON.stringify(full));
}

export function getPendingTwoFactor(): PendingTwoFactor | null {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as PendingTwoFactor;
    if (!parsed?.createdAt) return null;

    const age = Date.now() - parsed.createdAt;
    if (age > MAX_AGE_MS) {
      clearPendingTwoFactor();
      return null;
    }

    return parsed;
  } catch {
    clearPendingTwoFactor();
    return null;
  }
}

export function clearPendingTwoFactor() {
  sessionStorage.removeItem(KEY);
}