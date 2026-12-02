import { DomainError } from "@/core/errors/domain-error";

export const MIN_SUPERVISION_QUOTA = 5;
export const MAX_SUPERVISION_QUOTA = 7;

export function remainingQuota(quota: number, acceptedCount: number): number {
  return Math.max(0, quota - acceptedCount);
}

export function hasOpenCapacity(quota: number, acceptedCount: number): boolean {
  return acceptedCount < quota;
}

export function assertHasOpenCapacity(
  quota: number,
  acceptedCount: number,
): void {
  if (!hasOpenCapacity(quota, acceptedCount)) {
    throw new DomainError(
      "conflict",
      "This coordinator has reached their maximum supervision quota.",
    );
  }
}

export function isWithinQuotaRange(quota: number): boolean {
  return (
    Number.isInteger(quota) &&
    quota >= MIN_SUPERVISION_QUOTA &&
    quota <= MAX_SUPERVISION_QUOTA
  );
}
