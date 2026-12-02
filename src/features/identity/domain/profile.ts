import { z } from "zod";
import { DomainError } from "@/core/errors/domain-error";

export const MIN_COORDINATOR_QUOTA = 5;
export const MAX_COORDINATOR_QUOTA = 7;

export const studentProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(80, "Display name must be 80 characters or fewer."),
  studyGroup: z
    .string()
    .trim()
    .min(2, "Study group is required.")
    .max(32, "Study group must be 32 characters or fewer.")
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9 _-]*$/,
      "Study group may only contain letters, numbers, spaces, hyphens, or underscores.",
    ),
});

export const coordinatorProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(80, "Display name must be 80 characters or fewer."),
  researchAreas: z
    .string()
    .trim()
    .min(3, "Provide at least one research area.")
    .max(300, "Research areas must be 300 characters or fewer."),
  quota: z.coerce
    .number()
    .int("Quota must be a whole number.")
    .min(
      MIN_COORDINATOR_QUOTA,
      `Coordinator quota must be between ${MIN_COORDINATOR_QUOTA} and ${MAX_COORDINATOR_QUOTA}.`,
    )
    .max(
      MAX_COORDINATOR_QUOTA,
      `Coordinator quota must be between ${MIN_COORDINATOR_QUOTA} and ${MAX_COORDINATOR_QUOTA}.`,
    ),
});

export type StudentProfileInput = z.output<typeof studentProfileSchema>;
export type CoordinatorProfileInput = z.output<typeof coordinatorProfileSchema>;

export function parseResearchAreas(raw: string): string[] {
  return raw
    .split(",")
    .map((area) => area.trim())
    .filter((area) => area.length > 0);
}

export function computeRemainingCapacity(
  quota: number,
  acceptedCount: number,
): number {
  return Math.max(0, quota - acceptedCount);
}

export function assertQuotaCoversAccepted(
  quota: number,
  acceptedCount: number,
): void {
  if (quota < MIN_COORDINATOR_QUOTA || quota > MAX_COORDINATOR_QUOTA) {
    throw new DomainError(
      "validation_failed",
      `Coordinator quota must be between ${MIN_COORDINATOR_QUOTA} and ${MAX_COORDINATOR_QUOTA}.`,
    );
  }
  if (quota < acceptedCount) {
    throw new DomainError(
      "conflict",
      `Quota (${quota}) cannot be lower than currently supervised students (${acceptedCount}).`,
    );
  }
}
