import { timingSafeEqual } from "node:crypto";
import { UserRole } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { getEventsConfig } from "@/core/config/app-config";
import { DomainError } from "@/core/errors/domain-error";
import { errorResponse } from "@/core/errors/mapper";
import { dispatchDueMilestoneReminders } from "@/features/supervision/data/milestone-repository";

function hasInternalBearerToken(request: Request): boolean {
  const token = getEventsConfig().internalToken;
  if (!token) {
    return false;
  }
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${token}`);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function POST(request: Request) {
  try {
    if (hasInternalBearerToken(request)) {
      const summary = await dispatchDueMilestoneReminders({});
      return Response.json({ success: true, ...summary });
    }

    const user = await getSessionUser();
    if (!user) {
      throw new DomainError("unauthenticated", "Sign in to continue.");
    }
    const allowed =
      user.roles.includes(UserRole.ADMINISTRATOR) ||
      user.roles.includes(UserRole.SECRETARY) ||
      user.roles.includes(UserRole.COORDINATOR);
    if (!allowed) {
      throw new DomainError(
        "forbidden",
        "You do not have permission to dispatch reminders.",
      );
    }

    const isStaff =
      user.roles.includes(UserRole.ADMINISTRATOR) ||
      user.roles.includes(UserRole.SECRETARY);
    const summary = await dispatchDueMilestoneReminders({
      actorId: user.id,
      coordinatorUserId: isStaff ? undefined : user.id,
    });
    return Response.json({ success: true, ...summary });
  } catch (error) {
    return errorResponse(error);
  }
}
