import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { auth } from '../better-auth.server';
import type { AuthUser } from '../types/auth-user';

type RequestWithUser = Request & {
  user?: AuthUser;
  session?: unknown;
};

@Injectable()
export class BetterAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();

    // Better Auth reads cookies from headers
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
