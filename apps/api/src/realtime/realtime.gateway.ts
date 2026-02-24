import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';
import cookie from 'cookie';
import { prisma } from '@orionops/db';

type JwtPayload = {
  sub?: string;
  userId?: string;
  [k: string]: unknown;
};

@WebSocketGateway({
  cors: {
    origin: process.env.WEB_URL ?? 'http://localhost:3000',
    credentials: true,
  },
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  private getUserIdFromPayload(payload: JwtPayload): string | null {
    const userId = payload.sub ?? payload.userId;
    return typeof userId === 'string' && userId.length > 0 ? userId : null;
  }

  private async getUserIdFromHandshake(socket: Socket): Promise<string | null> {
    const accessSecret = this.config.get<string>('JWT_ACCESS_SECRET');
    if (!accessSecret) return null;

    const cookies = cookie.parse(socket.handshake.headers.cookie ?? '');

    // If you know cookie names, add them here. Otherwise we try all values.
    const preferred = [
      cookies['access_token'],
      cookies['accessToken'],
      cookies['jwt'],
      cookies['token'],
    ].filter(Boolean) as string[];

    const candidates =
      preferred.length > 0 ? preferred : Object.values(cookies);

    for (const value of candidates) {
      if (!value) continue;
      try {
        const payload = await this.jwt.verifyAsync(value, {
          secret: accessSecret,
        });

        const userId = this.getUserIdFromPayload(payload);
        if (userId) return userId;
      } catch {
        // ignore invalid cookie values
      }
    }

    return null;
  }

  async handleConnection(socket: Socket) {
    const userId = await this.getUserIdFromHandshake(socket);
    if (!userId) {
      socket.disconnect(true);
      return;
    }

    socket.data.userId = userId;

    // Recommended: auto-join all workspaces the user belongs to.
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true },
    });

    for (const m of memberships) {
      await socket.join(`workspace:${m.workspaceId}`);
    }
  }

  async handleDisconnect(_socket: Socket) {
    // noop
  }

  /**
   * Optional explicit join for UI workspace switching.
   * Now enforced: only members can join.
   */
  @SubscribeMessage('workspace:join')
  async joinWorkspace(
    @MessageBody() body: { workspaceId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const workspaceId = body?.workspaceId?.trim();
    if (!workspaceId) return { ok: false };

    const userId = socket.data.userId as string | undefined;
    if (!userId) return { ok: false };

    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
      select: { role: true },
    });

    if (!membership) return { ok: false };

    await socket.join(`workspace:${workspaceId}`);
    return { ok: true, role: membership.role };
  }

  emitAuditEvent(workspaceId: string, event: unknown) {
    this.server.to(`workspace:${workspaceId}`).emit('audit:event', event);
  }
}
