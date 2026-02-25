import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import * as bcrypt from 'bcryptjs';

import { prisma } from '@orionops/db';

type ApiKeyAuth = {
  type: 'api-key';
  workspaceId: string;
  scopes: string[];
  apiKeyId: string;
};

type ReqWithAuth = Request & { auth?: ApiKeyAuth };

@Injectable()
export class ApiKeyGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ReqWithAuth>();

    const raw = req.header('x-api-key');
    if (!raw) {
      // no header: do not authenticate here
      return true;
    }

    const prefix = this.extractPrefix(raw);
    if (!prefix) throw new UnauthorizedException('Invalid API key format');

    const apiKey = await prisma.apiKey.findFirst({
      where: { prefix },
      select: {
        id: true,
        hashedKey: true,
        revokedAt: true,
        workspaceId: true,
        scopes: true,
      },
    });

    if (!apiKey) throw new UnauthorizedException('Invalid API key');
    if (apiKey.revokedAt) throw new UnauthorizedException('API key revoked');

    const ok = await bcrypt.compare(raw, apiKey.hashedKey);
    if (!ok) throw new UnauthorizedException('Invalid API key');

    req.auth = {
      type: 'api-key',
      apiKeyId: apiKey.id,
      workspaceId: apiKey.workspaceId,
      scopes: apiKey.scopes ?? [],
    };

    await prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsedAt: new Date() },
    });

    return true;
  }

  private extractPrefix(value: string): string | null {
    // expecting: orx_live_<hex...>
    const parts = value.split('_');
    if (parts.length < 3) return null;

    const tokenPart = parts[2] ?? '';
    const prefixToken = tokenPart.slice(0, 8);
    if (!prefixToken) return null;

    return `orx_live_${prefixToken}`;
  }
}
