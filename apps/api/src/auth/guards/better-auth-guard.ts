// apps/api/src/auth/guards/better-auth.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { auth } from '../../better-auth.server';

type AuthUser = { id: string; email: string; name: string | null };

function toWebHeaders(req: Request): Headers {
  const h = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') h.set(key, value);
    else if (Array.isArray(value)) for (const v of value) h.append(key, v);
  }
  return h;
}

@Injectable()
export class BetterAuthGuard implements CanActivate {
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();

    const session = await auth.api.getSession({
      headers: toWebHeaders(req),
    });

    const user = (session as any)?.user as
      | { id: string; email?: string; name?: string | null }
      | undefined;

    if (!user?.id) throw new UnauthorizedException('Unauthorized');

    // Attach to req so @CurrentUser() and other guards can use it
    (req as any).user = {
      id: user.id,
      email: user.email ?? '',
      name: user.name ?? null,
    } satisfies AuthUser;

    // Optional: expose full session if you want later
    (req as any).authSession = session;

    return true;
  }
}
