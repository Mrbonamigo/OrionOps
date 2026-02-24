// packages/db/src/client.ts
import { PrismaClient } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

let prismaSingleton: PrismaClient | null = null;

function requireEnv(name: string) {
  const v = process.env[name];
  if (!v)
    throw new Error(
      `${name} is missing at runtime (process.env.${name} is empty).`,
    );
  return v;
}

export function getPrisma(): PrismaClient {
  if (prismaSingleton) return prismaSingleton;

  const connectionString = requireEnv("DATABASE_URL");
  const adapter = new PrismaPg({ connectionString });

  prismaSingleton = new PrismaClient({ adapter });
  return prismaSingleton;
}

export const prisma = getPrisma();
