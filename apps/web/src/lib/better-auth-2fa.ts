type EnableTwoFactorResponse = {
  totpURI: string;
  backupCodes: string[];
};

type VerifyTotpResponse = {
  success: boolean;
};

function getBaseUrl() {
  // Prefer a dedicated API URL if you have one
  // e.g. NEXT_PUBLIC_API_URL="http://localhost:3001"
  return process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const base = getBaseUrl();
  const url = `${base}${path}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "include", // IMPORTANT: cookie-based auth
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let message = "Request failed";
    try {
      const data = await res.json();
      message = data?.message ?? data?.error ?? message;
    } catch {}
    throw new Error(message);
  }

  return (await res.json()) as T;
}

/**
 * Better Auth 2FA endpoints (plugin).
 * If your API mounts Better Auth under a prefix, adjust the paths here.
 */
export async function enableTwoFactor(
  password: string,
): Promise<EnableTwoFactorResponse> {
  // Commonly: POST /two-factor/enable
  return postJson<EnableTwoFactorResponse>("/two-factor/enable", { password });
}

export async function verifyTotp(
  code: string,
  trustDevice = false,
): Promise<VerifyTotpResponse> {
  // Commonly: POST /two-factor/verify-totp
  return postJson<VerifyTotpResponse>("/two-factor/verify-totp", {
    code,
    trustDevice,
  });
}
