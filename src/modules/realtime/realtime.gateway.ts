import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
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
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import type { JwtPayload } from '../auth/strategies/jwt.strategy.js';

interface AuthenticatedSocket extends Socket {
  data: {
    userId?: string;
    bbmPin?: string;
  };
}

@WebSocketGateway({
  namespace: '/bbm',
  cors: { origin: '*' },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ||
        client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.config.get<string>(
          'JWT_SECRET',
          'dev-jwt-secret-change-in-production',
        ),
      });

      client.data.userId = payload.sub;
      client.data.bbmPin = payload.bbmPin;

      await client.join(`user:${payload.sub}`);
      await this.redis.setUserOnline(payload.sub);

      this.server.emit('presence:update', {
        userId: payload.sub,
        online: true,
        timestamp: new Date().toISOString(),
      });
    } catch {
      this.logger.warn(`Rejected unauthenticated WebSocket client ${client.id}`);
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    const userId = client.data.userId;
    if (!userId) return;

    await this.redis.setUserOffline(userId);
    this.server.emit('presence:update', {
      userId,
      online: false,
      timestamp: new Date().toISOString(),
    });
  }

  @SubscribeMessage('conversation:join')
  async handleJoinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { conversationId: string },
  ) {
    if (!body?.conversationId) return;
    await client.join(`conversation:${body.conversationId}`);
    return { joined: body.conversationId };
  }

  @SubscribeMessage('typing:update')
  handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { conversationId: string; isTyping: boolean },
  ) {
    if (!body?.conversationId || !client.data.userId) return;
    client.to(`conversation:${body.conversationId}`).emit('typing:update', {
      conversationId: body.conversationId,
      userId: client.data.userId,
      isTyping: Boolean(body.isTyping),
    });
  }

  emitToConversation(conversationId: string, event: string, payload: unknown) {
    this.server?.to(`conversation:${conversationId}`).emit(event, payload);
  }

  emitToUsers(userIds: string[], event: string, payload: unknown) {
    if (!this.server) return;
    for (const userId of userIds) {
      this.server.to(`user:${userId}`).emit(event, payload);
    }
  }
}
