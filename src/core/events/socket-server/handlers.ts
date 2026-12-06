import type { Socket } from "socket.io";
import { errorContext, logger } from "../../logging/logger";
import { canSubscribe, type RealtimeUser } from "../authorization";
import { REALTIME_EVENTS, parseChannel } from "../channels";

interface AckResult {
  ok: boolean;
  error?: string;
}

export function createSubscribeHandler(socket: Socket, user: RealtimeUser) {
  return async (name: unknown, ack?: unknown) => {
    const reply = (result: AckResult) => {
      if (typeof ack === "function") {
        (ack as (result: AckResult) => void)(result);
      }
    };
    const channel = parseChannel(name);
    if (!channel) {
      reply({ ok: false, error: "invalid_channel" });
      return;
    }
    try {
      if (!(await canSubscribe(user, channel))) {
        reply({ ok: false, error: "forbidden" });
        return;
      }
      await socket.join(name as string);
      reply({ ok: true });
    } catch (error) {
      logger.error("socket subscribe failed", errorContext(error));
      reply({ ok: false, error: "internal_error" });
    }
  };
}

export function createUnsubscribeHandler(socket: Socket) {
  return async (name: unknown) => {
    if (parseChannel(name)) {
      await socket.leave(name as string);
    }
  };
}

export function createTypingHandler(socket: Socket, user: RealtimeUser) {
  return (input: unknown) => {
    if (typeof input !== "object" || input === null) {
      return;
    }
    const { channel: name, typing } = input as Record<string, unknown>;
    const channel = parseChannel(name);
    if (
      !channel ||
      channel.kind !== "conversation" ||
      typeof typing !== "boolean" ||
      !socket.rooms.has(name as string)
    ) {
      return;
    }
    socket.to(name as string).emit(REALTIME_EVENTS.MESSAGE_TYPING, {
      conversationId: channel.id,
      userId: user.id,
      typing,
    });
  };
}
