// apps/api/src/better-auth.server.ts
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { twoFactor } from 'better-auth/plugins';
import { prisma } from '@orionops/db';

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`${name} is missing in process.env`);
  return v;
}

function envList(name: string, fallback: string[]): string[] {
  const v = process.env[name];
  if (!v?.trim()) return fallback;
  return v
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Server-side Better Auth instance for the Nest API.
 * Used to validate sessions (getSession) based on request headers/cookies.
 */
export const auth = betterAuth({
  secret: requireEnv('BETTER_AUTH_SECRET'),
  baseURL: requireEnv('BETTER_AUTH_URL'),

  // Important for Origin checks (curl needs Origin header too).
  trustedOrigins: envList('BETTER_AUTH_TRUSTED_ORIGINS', [
    requireEnv('WEB_URL'), // e.g. http://localhost:3000
    'http://localhost:3001', // API origin in dev (if you ever hit it directly)
  ]),

  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: { enabled: true },
  plugins: [twoFactor()],
});

export type BetterAuthSession = Awaited<
  ReturnType<(typeof auth)['api']['getSession']>
>;
