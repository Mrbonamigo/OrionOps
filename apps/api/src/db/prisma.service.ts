import { Injectable } from '@nestjs/common';

// IMPORTANT:
// Replace "@orionops/db" with your actual workspace package name if different.
// This project tree shows a "packages/db" package that likely exports a Prisma client instance.
import { prisma } from '@orionops/db';

/**
 * PrismaService exposes the application's Prisma client via NestJS DI.
 * We do NOT extend PrismaClient here because this repository uses a shared DB package
 * (packages/db) that exports a configured Prisma client instance.
 */
@Injectable()
export class PrismaService {
  /**
   * The Prisma client instance coming from the shared DB package.
   * It is expected to expose model delegates like client.project, client.task, etc.
   */
  public readonly client = prisma;
}
