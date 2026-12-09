import { UserRole } from "@prisma/client";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function extractEmailDomain(email: string): string | null {
  const normalized = normalizeEmail(email);
  const atIndex = normalized.lastIndexOf("@");
  if (atIndex <= 0 || atIndex === normalized.length - 1) {
    return null;
  }
  return normalized.slice(atIndex + 1);
}

export function isAllowedUniversityEmail(
  email: string,
  allowedDomains: string[],
): boolean {
  const domain = extractEmailDomain(email);
  if (!domain) {
    return false;
  }
  return allowedDomains.some((allowed) => {
    const target = allowed.trim().toLowerCase();
    return (
      target.length > 0 && (domain === target || domain.endsWith(`.${target}`))
    );
  });
}

export function inferInitialRoleFromEmail(email: string): UserRole {
  const normalized = normalizeEmail(email);
  if (
    normalized.includes("@student.") ||
    normalized.includes(".student@") ||
    normalized.startsWith("student")
  ) {
    return UserRole.STUDENT;
  }
  if (
    normalized.startsWith("admin") ||
    normalized.startsWith("secretary") ||
    normalized.includes("@admin.")
  ) {
    return UserRole.ADMINISTRATOR;
  }
  return UserRole.STUDENT;
}

export function defaultHomePathForRoles(roles: UserRole[]): string {
  if (
    roles.includes(UserRole.ADMINISTRATOR) ||
    roles.includes(UserRole.SECRETARY)
  ) {
    return "/accounts";
  }
  if (roles.includes(UserRole.COMMITTEE_PRESIDENT)) {
    return "/coordinator/schedule?tab=grading";
  }
  if (roles.includes(UserRole.COORDINATOR)) {
    return "/overview";
  }
  if (roles.includes(UserRole.STUDENT)) {
    return "/supervision";
  }
  if (roles.includes(UserRole.COMMITTEE_MEMBER)) {
    return "/coordinator/schedule?tab=grading";
  }
  return "/onboarding";
}

export function isPublicRoute(pathname: string): boolean {
  if (pathname === "/sign-in") {
    return true;
  }
  if (pathname.startsWith("/api/auth/")) {
    return true;
  }
  if (pathname === "/api/reminders/dispatch") {
    return true;
  }
  return false;
}

const OPEN_PATHS = ["/", "/overview", "/onboarding"];

const STAFF_ROLES = [UserRole.ADMINISTRATOR, UserRole.SECRETARY];
const COMMITTEE_ROLES = [
  UserRole.COMMITTEE_MEMBER,
  UserRole.COMMITTEE_PRESIDENT,
];

type PathAccessRule = {
  prefixes: string[];
  allowedRoles: UserRole[];
};

const PATH_ACCESS_RULES: PathAccessRule[] = [
  {
    prefixes: ["/accounts", "/committees", "/dossiers", "/reports", "/admin"],
    allowedRoles: STAFF_ROLES,
  },
  {
    prefixes: ["/coordinator/schedule"],
    allowedRoles: [...COMMITTEE_ROLES, UserRole.COORDINATOR, ...STAFF_ROLES],
  },
  {
    prefixes: ["/students", "/coordinator"],
    allowedRoles: [UserRole.COORDINATOR, ...STAFF_ROLES],
  },
  {
    prefixes: ["/proposals", "/supervision", "/defense", "/messages"],
    allowedRoles: [UserRole.STUDENT, UserRole.COORDINATOR, ...STAFF_ROLES],
  },
];

export function canAccessPath(pathname: string, roles: UserRole[]): boolean {
  if (OPEN_PATHS.includes(pathname) || pathname.startsWith("/api/")) {
    return true;
  }

  const rule = PATH_ACCESS_RULES.find((candidate) =>
    candidate.prefixes.some((prefix) => pathname.startsWith(prefix)),
  );
  if (!rule) {
    return true;
  }
  return rule.allowedRoles.some((role) => roles.includes(role));
}
