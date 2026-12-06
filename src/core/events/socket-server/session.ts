import type { Server } from "socket.io";
import { UserRole } from "@prisma/client";
import { errorContext, logger } from "../../logging/logger";
import type { RealtimeUser } from "../authorization";

const SESSION_LOOKUP_TIMEOUT_MS = 3_000;
const MAX_TIMER_MS = 2 ** 31 - 1;
const KNOWN_ROLES = new Set<string>(Object.values(UserRole));

interface AuthenticatedSession {
  user: RealtimeUser;
  expiresAt: number | null;
}

export function userOf(socket: { data: unknown }): RealtimeUser {
  return (socket.data as { user: RealtimeUser }).user;
}

async function resolveSession(
  cookie: string | undefined,
  sessionUrl: string,
): Promise<AuthenticatedSession | null> {
  if (!cookie) {
    return null;
  }
  const response = await fetch(sessionUrl, {
    headers: { cookie },
    signal: AbortSignal.timeout(SESSION_LOOKUP_TIMEOUT_MS),
  });
  if (!response.ok) {
    return null;
  }
  const body = (await response.json()) as {
    user?: { id?: unknown; roles?: unknown };
    expires?: unknown;
  } | null;
  const id = body?.user?.id;
  const roles = body?.user?.roles;
  if (typeof id !== "string" || id === "" || !Array.isArray(roles)) {
    return null;
  }
  const expiresAt =
    typeof body?.expires === "string" ? Date.parse(body.expires) : Number.NaN;
  return {
    user: {
      id,
      roles: roles.filter(
        (role): role is UserRole =>
          typeof role === "string" && KNOWN_ROLES.has(role),
      ),
    },
    expiresAt: Number.isNaN(expiresAt) ? null : expiresAt,
  };
}

export function createSessionMiddleware(
  sessionUrl: string,
): Parameters<Server["use"]>[0] {
  return async (socket, next) => {
    try {
      const session = await resolveSession(
        socket.handshake.headers.cookie,
        sessionUrl,
      );
      if (!session) {
        next(new Error("unauthorized"));
        return;
      }
      socket.data = { user: session.user };
      if (session.expiresAt !== null) {
        const remaining = Math.max(session.expiresAt - Date.now(), 0);
        const timer = setTimeout(
          () => socket.disconnect(true),
          Math.min(remaining, MAX_TIMER_MS),
        );
        socket.on("disconnect", () => clearTimeout(timer));
      }
      next();
    } catch (error) {
      logger.warn("socket authentication failed", errorContext(error));
      next(new Error("unauthorized"));
    }
  };
}
