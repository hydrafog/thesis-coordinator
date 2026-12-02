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
  if (roles.includes(UserRole.COORDINATOR)) {
    return "/overview";
  }
  if (roles.includes(UserRole.STUDENT)) {
    return "/overview";
  }
  if (
    roles.includes(UserRole.COMMITTEE_PRESIDENT) ||
    roles.includes(UserRole.COMMITTEE_MEMBER)
  ) {
    return "/gradebook";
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

export function canAccessPath(pathname: string, roles: UserRole[]): boolean {
  if (
    pathname === "/" ||
    pathname === "/overview" ||
    pathname === "/onboarding" ||
    pathname.startsWith("/api/")
  ) {
    return true;
  }

  const isStaff =
    roles.includes(UserRole.ADMINISTRATOR) ||
    roles.includes(UserRole.SECRETARY);
  const isCoordinator = roles.includes(UserRole.COORDINATOR);
  const isStudent = roles.includes(UserRole.STUDENT);
  const isCommittee =
    roles.includes(UserRole.COMMITTEE_MEMBER) ||
    roles.includes(UserRole.COMMITTEE_PRESIDENT);

  if (
    pathname.startsWith("/accounts") ||
    pathname.startsWith("/committees") ||
    pathname.startsWith("/dossiers") ||
    pathname.startsWith("/reports") ||
    pathname.startsWith("/admin")
  ) {
    return isStaff;
  }

  if (
    pathname.startsWith("/students") ||
    pathname.startsWith("/review") ||
    pathname.startsWith("/coordinator")
  ) {
    return isCoordinator || isStaff;
  }

  if (pathname.startsWith("/gradebook")) {
    return isCommittee || isCoordinator || isStaff;
  }

  if (
    pathname.startsWith("/proposals") ||
    pathname.startsWith("/supervision") ||
    pathname.startsWith("/defense") ||
    pathname.startsWith("/results") ||
    pathname.startsWith("/messages")
  ) {
    return isStudent || isCoordinator || isStaff;
  }

  return true;
}
