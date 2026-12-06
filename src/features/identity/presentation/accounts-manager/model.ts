import { AccountStatus, UserRole } from "@prisma/client";
import type { StatusKey } from "@/core/ui/status-badge";
import type { AccountSummary } from "../../domain/user";

export interface AccountFilters {
  searchQuery: string;
  roleFilter: "ALL" | UserRole;
  statusFilter: "ALL" | AccountStatus;
}

export const ALL_ROLES: UserRole[] = [
  UserRole.STUDENT,
  UserRole.COORDINATOR,
  UserRole.COMMITTEE_MEMBER,
  UserRole.COMMITTEE_PRESIDENT,
  UserRole.SECRETARY,
  UserRole.ADMINISTRATOR,
];

export const ROLE_HINTS: Record<UserRole, string> = {
  [UserRole.STUDENT]: "Submits proposals and thesis drafts",
  [UserRole.COORDINATOR]: "Supervises students and reviews drafts",
  [UserRole.COMMITTEE_MEMBER]: "Scores assigned defense candidates",
  [UserRole.COMMITTEE_PRESIDENT]: "Can close grading sessions",
  [UserRole.SECRETARY]: "Verifies dossiers and manages schedules",
  [UserRole.ADMINISTRATOR]: "Full system and account access",
};

export const ALL_STATUSES: AccountStatus[] = [
  AccountStatus.ACTIVE,
  AccountStatus.INACTIVE,
  AccountStatus.SUSPENDED,
];

export function filterAccounts(
  accounts: AccountSummary[],
  { searchQuery, roleFilter, statusFilter }: AccountFilters,
): AccountSummary[] {
  const query = searchQuery.trim().toLowerCase();
  return accounts.filter((account) => {
    if (
      query &&
      !account.name.toLowerCase().includes(query) &&
      !account.email.toLowerCase().includes(query)
    ) {
      return false;
    }
    if (roleFilter !== "ALL" && !account.roles.includes(roleFilter)) {
      return false;
    }
    if (statusFilter !== "ALL" && account.status !== statusFilter) {
      return false;
    }
    return true;
  });
}

export function accountStatusKey(status: AccountStatus): StatusKey {
  return status === "ACTIVE"
    ? "approved"
    : status === "INACTIVE"
      ? "pending"
      : "rejected";
}
