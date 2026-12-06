import { timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Server } from "socket.io";
import { errorContext, logger } from "../../logging/logger";
import {
  isRealtimeEvent,
  parseChannel,
  type RealtimeEventName,
} from "../channels";
import { userOf } from "./session";

const MAX_BODY_BYTES = 64 * 1024;

interface PublishRequest {
  channel: string;
  event: RealtimeEventName;
  payload: object;
  excludeUserId?: string;
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) {
      throw new Error("payload too large");
    }
    chunks.push(Buffer.from(buffer));
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function hasValidToken(request: IncomingMessage, token: string): boolean {
  const header = request.headers.authorization ?? "";
  const expected = Buffer.from(`Bearer ${token}`);
  const actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function parsePublishRequest(body: unknown): PublishRequest | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { channel, event, payload, excludeUserId } = body as Record<
    string,
    unknown
  >;
  if (
    !parseChannel(channel) ||
    !isRealtimeEvent(event) ||
    typeof payload !== "object" ||
    payload === null
  ) {
    return null;
  }
  return {
    channel: channel as string,
    event,
    payload,
    excludeUserId:
      typeof excludeUserId === "string" ? excludeUserId : undefined,
  };
}

function respond(response: ServerResponse, status: number, body: object) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

export async function handleHttpRequest(
  request: IncomingMessage,
  response: ServerResponse,
  io: Server,
  internalToken: string | null,
) {
  if (request.method === "GET" && request.url === "/healthz") {
    respond(response, 200, { status: "ok" });
    return;
  }
  if (request.method !== "POST" || request.url !== "/internal/publish") {
    respond(response, 404, { error: "not_found" });
    return;
  }
  if (!internalToken || !hasValidToken(request, internalToken)) {
    respond(response, 401, { error: "unauthorized" });
    return;
  }
  try {
    const message = parsePublishRequest(await readJson(request));
    if (!message) {
      respond(response, 400, { error: "invalid_request" });
      return;
    }
    const sockets = await io.in(message.channel).fetchSockets();
    const recipients = new Set(
      sockets
        .map((socket) => userOf(socket).id)
        .filter((id) => id !== message.excludeUserId),
    );
    io.in(message.channel).emit(message.event, message.payload);
    respond(response, 200, { recipients: recipients.size });
  } catch (error) {
    logger.warn("internal publish failed", errorContext(error));
    respond(response, 400, { error: "invalid_request" });
  }
}
