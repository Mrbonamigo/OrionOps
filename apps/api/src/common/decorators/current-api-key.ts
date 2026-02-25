import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

type ApiKeyAuth = {
  type: 'api-key';
  workspaceId: string;
  scopes: string[];
  apiKeyId: string;
};

type Req = Request & { auth?: ApiKeyAuth };

/**
 * Returns API key auth context when authenticated via x-api-key.
 * Returns null for session-authenticated requests.
 */
export const CurrentApiKey = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ApiKeyAuth | null => {
    const req = ctx.switchToHttp().getRequest<Req>();
    return req.auth ?? null;
  },
);
