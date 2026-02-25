import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';

import { prisma } from '@orionops/db';

type CreateApiKeyInput = {
  workspaceId: string;
  createdById: string;
  name: string;
  scopes: string[];
};

@Injectable()
export class ApiKeysService {
  /**
   * Generates a raw API key and stores only a hash.
   * The raw key is returned ONCE.
   */
  async create(input: CreateApiKeyInput) {
    const { raw, prefix } = this.generateKey();

    const hashedKey = await bcrypt.hash(raw, 12);

    const apiKey = await prisma.apiKey.create({
      data: {
        name: input.name,
        prefix,
        hashedKey,
        scopes: input.scopes ?? [],
        workspaceId: input.workspaceId,
        createdById: input.createdById,
      },
      select: {
        id: true,
        name: true,
        prefix: true,
        scopes: true,
        workspaceId: true,
        createdAt: true,
        revokedAt: true,
        lastUsedAt: true,
      },
    });

    return {
      apiKey: raw, // plaintext only once
      record: apiKey,
    };
  }

  async list(workspaceId: string) {
    return prisma.apiKey.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        prefix: true,
        scopes: true,
        workspaceId: true,
        createdAt: true,
        revokedAt: true,
        lastUsedAt: true,
        createdById: true,
      },
    });
  }

  async revoke(workspaceId: string, apiKeyId: string) {
    const existing = await prisma.apiKey.findFirst({
      where: { id: apiKeyId, workspaceId },
      select: { id: true, revokedAt: true },
    });

    if (!existing) throw new NotFoundException('API key not found');
    if (existing.revokedAt) return { ok: true };

    await prisma.apiKey.update({
      where: { id: apiKeyId },
      data: { revokedAt: new Date() },
    });

    return { ok: true };
  }

  /**
   * Minimal scope policy for creating keys.
   * Keep this strict: only admins/owners should create keys.
   *
   * If you prefer to enforce via RolesGuard/RequireRole, you can delete this method
   * and rely solely on RBAC decorators in the controller.
   */
  assertCanManageApiKeys(userRole: string | undefined) {
    // adjust to your actual role names if needed
    const allowed = new Set(['OWNER', 'ADMIN']);
    if (!userRole || !allowed.has(userRole)) {
      throw new ForbiddenException('Insufficient role to manage API keys');
    }
  }

  private generateKey() {
    // raw key: orx_live_<hex>
    const raw = `orx_live_${randomBytes(24).toString('hex')}`;

    // prefix stored for quick lookup: orx_live_<first 8 chars of token> (stable)
    // We'll use the first 8 chars of the random hex section for prefix uniqueness.
    const tokenPart = raw.split('_')[2] ?? '';
    const prefixToken = tokenPart.slice(0, 8);
    const prefix = `orx_live_${prefixToken}`;

    return { raw, prefix };
  }
}
