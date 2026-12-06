import {
  createServer,
  type IncomingMessage,
  type Server as HttpServer,
  type ServerResponse,
} from "node:http";
import { Server } from "socket.io";
import { getEventsConfig } from "../config/app-config";
import {
  createSubscribeHandler,
  createTypingHandler,
  createUnsubscribeHandler,
} from "./socket-server/handlers";
import { handleHttpRequest } from "./socket-server/http";
import { createSessionMiddleware, userOf } from "./socket-server/session";

export interface EventsServer {
  httpServer: HttpServer;
  io: Server;
  listen: (port?: number) => Promise<void>;
  close: () => Promise<void>;
}

export function createEventsServer(): EventsServer {
  const config = getEventsConfig();
  const sessionUrl = `${config.appInternalUrl}/api/auth/session`;

  const httpServer = createServer((request, response) => {
    void handleHttp(request, response);
  });

  const io = new Server(httpServer, {
    cors: { origin: config.allowedOrigin, credentials: true },
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      callback(null, origin === undefined || origin === config.allowedOrigin);
    },
  });

  async function handleHttp(
    request: IncomingMessage,
    response: ServerResponse,
  ) {
    await handleHttpRequest(request, response, io, config.internalToken);
  }

  io.use(createSessionMiddleware(sessionUrl));

  io.on("connection", (socket) => {
    const user = userOf(socket);

    socket.on("subscribe", createSubscribeHandler(socket, user));
    socket.on("unsubscribe", createUnsubscribeHandler(socket));
    socket.on("typing", createTypingHandler(socket, user));
  });

  return {
    httpServer,
    io,
    listen: (port = config.port) =>
      new Promise<void>((resolve) => {
        httpServer.listen(port, resolve);
      }),
    close: () =>
      new Promise<void>((resolve) => {
        void io.close(() => resolve());
      }),
  };
}
