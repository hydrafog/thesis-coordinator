import { MilestoneState } from "@prisma/client";
import { z } from "zod";
import { idSchema } from "@/lib/validation/schemas";

export const DEFAULT_REMINDER_WINDOW_DAYS = 7;

export const createMilestoneSchema = z.object({
  thesisId: idSchema,
  title: z
    .string()
    .trim()
    .min(3, "Milestone title must be at least 3 characters.")
    .max(120, "Milestone title must be 120 characters or fewer."),
  description: z.string().trim().max(500).optional(),
  dueAt: z
    .string()
    .trim()
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      "Provide a valid due date.",
    ),
});

export const milestoneIdInputSchema = z.object({
  milestoneId: idSchema,
});

export type CreateMilestoneInput = z.output<typeof createMilestoneSchema>;

export type MilestoneUrgency =
  "completed" | "overdue" | "due-soon" | "upcoming";

export interface MilestoneView {
  id: string;
  thesisId: string;
  thesisTitle: string;
  studentName: string;
  title: string;
  description: string | null;
  dueAt: string;
  completedAt: string | null;
  state: MilestoneState;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function daysUntilDue(
  dueAt: Date | string,
  now: Date = new Date(),
): number {
  const target = typeof dueAt === "string" ? new Date(dueAt) : dueAt;
  return Math.ceil((target.getTime() - now.getTime()) / MS_PER_DAY);
}

export function classifyMilestoneUrgency(
  dueAt: Date | string,
  state: MilestoneState,
  now: Date = new Date(),
): MilestoneUrgency {
  if (state === MilestoneState.COMPLETED) {
    return "completed";
  }
  const days = daysUntilDue(dueAt, now);
  if (days < 0) {
    return "overdue";
  }
  if (days <= 3) {
    return "due-soon";
  }
  return "upcoming";
}

export function isWithinReminderWindow(
  dueAt: Date | string,
  state: MilestoneState,
  now: Date = new Date(),
  windowDays: number = DEFAULT_REMINDER_WINDOW_DAYS,
): boolean {
  if (state !== MilestoneState.PENDING) {
    return false;
  }
  return daysUntilDue(dueAt, now) <= windowDays;
}
