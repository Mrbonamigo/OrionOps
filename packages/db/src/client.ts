// packages/db/src/client.ts
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

let _client: PrismaClient | null = null;

function init() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is missing at runtime. Ensure Nest ConfigModule loads .env (apps/api/.env or repo root .env).",
    );
  }

  const adapter = new PrismaPg({ connectionString: url });
  _client = new PrismaClient({ adapter });
  return _client;
}

export function getPrisma(): PrismaClient {
  return _client ?? init();
}

/**
 * Keeps the old API: prisma.user.findMany(...)
 * but initializes the client only when first accessed.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    return (getPrisma() as any)[prop];
  },
});
