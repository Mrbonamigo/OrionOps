import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUser } from '../../auth/types/auth-user';

type ApiKeyAuth = {
  type: 'api-key';
  workspaceId: string;
  scopes: string[];
  apiKeyId: string;
};

type Req = Request & {
  user?: AuthUser;
  auth?: ApiKeyAuth;
};

/**
 * Returns the current session user when authenticated via cookie/session.
 * Returns null when the request is authenticated via API key.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | null => {
    const req = ctx.switchToHttp().getRequest<Req>();
    return req.user ?? null;
  },
);
