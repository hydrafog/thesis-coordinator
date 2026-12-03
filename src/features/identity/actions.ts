"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { signOut } from "@/core/auth/config";
import { requireRole, requireUser } from "@/core/auth/guards";
import { getAppUrl } from "@/core/config/app-config";
import { runAction, type ActionResult } from "@/core/errors/mapper";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { publishEvent } from "@/core/events/bus";
import { registrationConfirmation } from "@/core/mail/templates";
import { sendMail } from "@/core/mail/transport";
import { parseInput } from "@/lib/validation/schemas";
import {
  saveCoordinatorProfile,
  saveStudentProfile,
} from "./data/profile-repository";
import {
  findIdentityProfile,
  issueVerificationToken,
  updateAccountStatusAndRoles,
} from "./data/user-repository";
import {
  coordinatorProfileSchema,
  studentProfileSchema,
} from "./domain/profile";
import { adminUpdateAccountSchema } from "./domain/user";

export async function saveStudentProfileAction(
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(user, UserRole.STUDENT, UserRole.ADMINISTRATOR);
    const parsed = parseInput(studentProfileSchema, input);
    await saveStudentProfile(user.id, parsed);
    revalidatePath("/onboarding");
    revalidatePath("/overview");
    revalidatePath("/proposals");
    return {};
  });
}

export async function saveCoordinatorProfileAction(
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(user, UserRole.COORDINATOR, UserRole.ADMINISTRATOR);
    const parsed = parseInput(coordinatorProfileSchema, input);
    const updated = await saveCoordinatorProfile(user.id, parsed);

    await publishEvent({
      channel: EVENT_CHANNELS.coordinator(updated.coordinatorId),
      event: REALTIME_EVENTS.CAPACITY_CHANGED,
      payload: {
        coordinatorId: updated.coordinatorId,
        quota: updated.quota,
        acceptedCount: updated.acceptedCount,
        remainingCapacity: Math.max(0, updated.quota - updated.acceptedCount),
      },
    });

    revalidatePath("/onboarding");
    revalidatePath("/overview");
    revalidatePath("/students");
    revalidatePath("/proposals");
    return {};
  });
}

export async function resendConfirmationEmailAction(): Promise<
  ActionResult<{ delivered: boolean }>
> {
  return runAction(async () => {
    const user = await requireUser();
    const profile = await findIdentityProfile(user.id);
    if (!profile) {
      return { delivered: false };
    }
    const token = await issueVerificationToken(profile.email);
    const verifyUrl = `${getAppUrl()}/api/auth/verify?token=${encodeURIComponent(token)}`;
    const template = registrationConfirmation({
      recipientName: profile.name,
      verifyUrl,
    });
    const delivered = await sendMail({
      to: profile.email,
      subject: template.subject,
      text: template.text,
    });
    return { delivered };
  });
}

export async function adminUpdateAccountAction(
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(user, UserRole.ADMINISTRATOR, UserRole.SECRETARY);
    const parsed = parseInput(adminUpdateAccountSchema, input);
    await updateAccountStatusAndRoles({
      actorId: user.id,
      userId: parsed.userId,
      status: parsed.status,
      roles: parsed.roles,
    });
    revalidatePath("/accounts");
    revalidatePath("/proposals");
    return {};
  });
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/sign-in" });
}
