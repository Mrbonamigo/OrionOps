"use client";

import { createAuthClient } from "better-auth/client";
import { twoFactorClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [
    twoFactorClient({
      onTwoFactorRedirect() {
        // Global redirect when sign-in requires 2FA
        window.location.href = "/two-factor";
      },
    }),
  ],
});
