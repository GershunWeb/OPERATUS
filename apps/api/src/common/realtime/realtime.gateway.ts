import { WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server } from "socket.io";

@WebSocketGateway({ cors: { origin: process.env.APP_URL, credentials: true } })
export class RealtimeGateway {
  @WebSocketServer()
  server!: Server;

  emitBusinessEvent(businessId: string, event: string, payload: unknown) {
    this.server.to(`business:${businessId}`).emit(event, payload);
  }
}
