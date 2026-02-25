// apps/api/src/realtime/realtime.gateway.ts
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { ConfigService } from '@nestjs/config';

import { auth } from '../auth/better-auth.server'; // ajuste o path se o seu canônico for outro
import type { AuthUser } from '../auth/types/auth-user';

type SocketWithData = Socket & {
  data: { user?: AuthUser; workspaceId?: string };
};

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000'],
    credentials: true,
  },
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  constructor(private readonly config: ConfigService) {}

  async handleConnection(client: SocketWithData) {
    try {
      const cookie = client.handshake.headers.cookie ?? '';
      const origin =
        (client.handshake.headers.origin as string | undefined) ??
        this.config.get<string>('WEB_URL') ??
        'http://localhost:3000';

      const session = await auth.api.getSession({
        headers: {
          cookie,
          origin,
        } as any,
      });

      const user = (session as any)?.user;
      if (!user?.id) {
        client.disconnect(true);
        return;
      }

      client.data.user = {
        id: user.id,
        email: user.email,
        name: user.name ?? null,
      };
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(_client: SocketWithData) {
    // noop
  }

  // example: client joins workspace room
  @SubscribeMessage('workspace:join')
  async onJoin(
    @ConnectedSocket() client: SocketWithData,
    @MessageBody() body: { workspaceId: string },
  ) {
    if (!client.data.user) {
      client.disconnect(true);
      return;
    }


    client.join(`workspace:${body.workspaceId}`);
    client.data.workspaceId = body.workspaceId;

    return { ok: true };
  }

  emitAuditEvent(workspaceId: string, event: unknown) {
    this.server.to(`workspace:${workspaceId}`).emit('audit:event', event);
  }
}
