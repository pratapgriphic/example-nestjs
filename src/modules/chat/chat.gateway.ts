import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: true })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedClients = new Map<string, string>();

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
    this.connectedClients.set(client.id, 'anonymous');
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    this.connectedClients.delete(client.id);
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { room: string },
  ) {
    client.join(data.room);
    return { event: 'joined', data: `Joined room: ${data.room}` };
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { room: string },
  ) {
    client.leave(data.room);
    return { event: 'left', data: `Left room: ${data.room}` };
  }

  @SubscribeMessage('message')
  handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { room: string; message: string },
  ) {
    const username = this.connectedClients.get(client.id) || 'anonymous';
    const messageData = {
      user: username,
      message: data.message,
      timestamp: new Date().toISOString(),
    };
    this.server.to(data.room).emit('message', messageData);
    return messageData;
  }

  @SubscribeMessage('setUsername')
  handleSetUsername(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { username: string },
  ) {
    this.connectedClients.set(client.id, data.username);
    return { event: 'usernameSet', data: `Username set to: ${data.username}` };
  }

  sendNotificationToRoom(room: string, notification: string) {
    this.server.to(room).emit('notification', {
      message: notification,
      timestamp: new Date().toISOString(),
    });
  }
}
