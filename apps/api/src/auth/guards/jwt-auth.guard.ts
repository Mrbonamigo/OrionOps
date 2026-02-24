import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

type BAResponse = {
  user: { id: string; email: string; name?: string | null };
  session: { id: string; expiresAt: string };
} | null;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const cookie = req.headers.cookie ?? '';
    if (!cookie) throw new UnauthorizedException();

    const authUrl = process.env.AUTH_URL ?? 'http://localhost:3000';
    const res = await fetch(`${authUrl}/api/auth/get-session`, {
      method: 'GET',
      headers: { cookie },
    });

    if (!res.ok) throw new UnauthorizedException();

    const data = (await res.json()) as BAResponse;
    if (!data?.user?.id) throw new UnauthorizedException();

    (req as any).user = {
      id: data.user.id,
      email: data.user.email,
      name: data.user.name ?? null,
    };

    return true;
  }
}
