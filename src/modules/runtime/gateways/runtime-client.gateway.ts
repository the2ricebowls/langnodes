import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { RuntimeSnapshotDto } from '../dto/runtime-snapshot.dto';
import { RuntimeClientRegistryService } from '../services/runtime-client-registry.service';
import { RuntimeDeviceTokenService } from '../services/runtime-device-token.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class RuntimeClientGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(
    private readonly registry: RuntimeClientRegistryService,
    private readonly tokenService: RuntimeDeviceTokenService,
  ) {}

  handleConnection(client: Socket): void {
    client.emit('server:hello', { socketId: client.id });
  }

  handleDisconnect(client: Socket): void {
    this.registry.removeBySocketId(client.id);
  }

  @SubscribeMessage('client:runtime-snapshot')
  handleRuntimeSnapshot(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: RuntimeSnapshotDto,
  ) {
    const tokenPayload = this.tokenService.verify(this.resolveDeviceToken(client));
    return this.registry.upsertSnapshot({
      socket: client,
      socketId: client.id,
      ownerUserId: tokenPayload.ownerUserId,
      browserId: payload.browserId,
      runtimeSourceKey: payload.runtimeSourceKey,
      lastSeenAt: payload.snapshotAt ?? new Date().toISOString(),
      snapshot: {
        accessToken: payload.accessToken,
        cookieValue: payload.cookieValue,
        headers: payload.headers ?? {},
        loggedInEmail: payload.loggedInEmail ?? null,
        maxConcurrentJobs: payload.maxConcurrentJobs ?? null,
        pageUrl: payload.pageUrl ?? null,
        userAgent: payload.userAgent ?? null,
        userPaygateTier: payload.userPaygateTier ?? null,
      },
    });
  }

  private resolveDeviceToken(client: Socket): string {
    const authToken = client.handshake.auth?.deviceToken;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.trim();
    }

    const header = client.handshake.headers['x-runtime-device-token'];
    const headerToken = Array.isArray(header) ? header[0] : header;
    if (typeof headerToken === 'string' && headerToken.trim()) {
      return headerToken.trim();
    }

    throw new Error('Runtime device token is required');
  }
}
