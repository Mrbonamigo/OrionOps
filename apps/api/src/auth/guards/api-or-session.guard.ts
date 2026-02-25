import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

import { auth } from '../better-auth.server';
import type { AuthUser } from '../types/auth-user';

type ApiKeyAuth = {
  type: 'api-key';
  workspaceId: string;
  scopes: string[];
  apiKeyId: string;
};

type RequestWithAuth = Request & {
  user?: AuthUser;
  session?: unknown;
  auth?: ApiKeyAuth;
};

@Injectable()
export class ApiOrSessionGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithAuth>();

    // 1) If ApiKeyGuard already ran, accept it.
    if (req.auth?.type === 'api-key' && req.auth.apiKeyId) {
      return true;
    }

    // 2) Otherwise fallback to session via Better Auth
    const session = await auth.api.getSession({
      headers: req.headers as any,
    });

    const user = (session as any)?.user;
    if (!user?.id) {
      throw new UnauthorizedException('Unauthenticated');
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name ?? null,
    };

    req.session = session;

    return true;
  }
}
