"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { requireRole, requireUser } from "@/core/auth/guards";
import { runAction, type ActionResult } from "@/core/errors/mapper";
import { parseInput } from "@/lib/validation/schemas";
import {
  createMilestoneRecord,
  deleteMilestoneRecord,
  dispatchDueMilestoneReminders,
  toggleMilestoneState,
  type ReminderDispatchSummary,
} from "./data/milestone-repository";
import {
  createMilestoneSchema,
  milestoneIdInputSchema,
} from "./domain/milestone";

export async function createMilestoneAction(
  input: unknown,
): Promise<ActionResult<{ milestoneId: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(
      user,
      UserRole.COORDINATOR,
      UserRole.ADMINISTRATOR,
      UserRole.SECRETARY,
    );
    const parsed = parseInput(createMilestoneSchema, input);
    const milestoneId = await createMilestoneRecord(user, parsed);
    revalidatePath("/students");
    revalidatePath("/overview");
    revalidatePath("/supervision");
    return { milestoneId };
  });
}

export async function toggleMilestoneAction(
  input: unknown,
): Promise<ActionResult<{ state: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const parsed = parseInput(milestoneIdInputSchema, input);
    const state = await toggleMilestoneState(user, parsed.milestoneId);
    revalidatePath("/students");
    revalidatePath("/overview");
    revalidatePath("/supervision");
    return { state };
  });
}

export async function deleteMilestoneAction(
  input: unknown,
): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(
      user,
      UserRole.COORDINATOR,
      UserRole.ADMINISTRATOR,
      UserRole.SECRETARY,
    );
    const parsed = parseInput(milestoneIdInputSchema, input);
    await deleteMilestoneRecord(user, parsed.milestoneId);
    revalidatePath("/students");
    revalidatePath("/overview");
    revalidatePath("/supervision");
    return {};
  });
}

export async function dispatchRemindersAction(): Promise<
  ActionResult<ReminderDispatchSummary>
> {
  return runAction(async () => {
    const user = await requireUser();
    requireRole(
      user,
      UserRole.COORDINATOR,
      UserRole.ADMINISTRATOR,
      UserRole.SECRETARY,
    );
    const isStaff =
      user.roles.includes(UserRole.ADMINISTRATOR) ||
      user.roles.includes(UserRole.SECRETARY);
    const summary = await dispatchDueMilestoneReminders({
      actorId: user.id,
      coordinatorUserId: isStaff ? undefined : user.id,
    });
    return summary;
  });
}
