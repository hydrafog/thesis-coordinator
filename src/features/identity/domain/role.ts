import { UserRole } from "@prisma/client";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: "Student",
  COORDINATOR: "Coordinator",
  COMMITTEE_MEMBER: "Committee member",
  COMMITTEE_PRESIDENT: "Committee president",
  ADMINISTRATOR: "Administrator",
  SECRETARY: "Secretary",
};

export function formatPrimaryRole(roles: UserRole[]): string {
  if (roles.includes(UserRole.ADMINISTRATOR)) {
    return ROLE_LABELS.ADMINISTRATOR;
  }
  if (roles.includes(UserRole.SECRETARY)) {
    return ROLE_LABELS.SECRETARY;
  }
  if (roles.includes(UserRole.COMMITTEE_PRESIDENT)) {
    return ROLE_LABELS.COMMITTEE_PRESIDENT;
  }
  if (roles.includes(UserRole.COORDINATOR)) {
    return ROLE_LABELS.COORDINATOR;
  }
  if (roles.includes(UserRole.COMMITTEE_MEMBER)) {
    return ROLE_LABELS.COMMITTEE_MEMBER;
  }
  if (roles.includes(UserRole.STUDENT)) {
    return ROLE_LABELS.STUDENT;
  }
  return "Member";
}

export function navigationForRoles(roles: UserRole[]): NavGroup[] {
  const groups: NavGroup[] = [];
  const isStaff =
    roles.includes(UserRole.ADMINISTRATOR) ||
    roles.includes(UserRole.SECRETARY);
  const isCoordinator = roles.includes(UserRole.COORDINATOR);
  const isStudent = roles.includes(UserRole.STUDENT);
  const isCommittee =
    roles.includes(UserRole.COMMITTEE_MEMBER) ||
    roles.includes(UserRole.COMMITTEE_PRESIDENT);

  const workspaceItems: NavItem[] = [];
  if (isStudent || isCoordinator) {
    workspaceItems.push({
      href: "/overview",
      label: "Overview",
      icon: "grid-line",
    });
  }
  workspaceItems.push({
    href: "/onboarding",
    label: "Profile & settings",
    icon: "settings-1-line",
  });
  groups.push({ label: "Workspace", items: workspaceItems });

  if (isStudent) {
    groups.push({
      label: "Thesis work",
      items: [
        { href: "/proposals", label: "Coordinators", icon: "users-line" },
        {
          href: "/supervision",
          label: "Thesis",
          icon: "document-2-line",
        },
        { href: "/messages", label: "Messages", icon: "chat-1-line" },
      ],
    });
    groups.push({
      label: "Defense",
      items: [
        { href: "/defense", label: "Defense file", icon: "shield-line" },
        { href: "/results", label: "Results", icon: "clipboard-line" },
      ],
    });
  }

  if (isCoordinator) {
    groups.push({
      label: "Supervision",
      items: [
        { href: "/students", label: "Students", icon: "users-line" },
        { href: "/review", label: "Draft review", icon: "check-circle-line" },
        {
          href: "/coordinator/messages",
          label: "Messages",
          icon: "chat-1-line",
        },
        {
          href: "/coordinator/schedule",
          label: "Defense schedule",
          icon: "calendar-line",
        },
      ],
    });
  }

  if (isCommittee || isCoordinator) {
    groups.push({
      label: "Examination",
      items: [
        { href: "/gradebook", label: "Gradebook", icon: "clipboard-line" },
      ],
    });
  }

  if (isStaff) {
    groups.push({
      label: "Administration",
      items: [
        { href: "/accounts", label: "Accounts", icon: "users-line" },
        { href: "/committees", label: "Committees", icon: "shield-line" },
        {
          href: "/admin/schedule",
          label: "Defense schedule",
          icon: "calendar-line",
        },
        {
          href: "/dossiers",
          label: "Defense dossiers",
          icon: "document-2-line",
        },
        {
          href: "/reports",
          label: "Reports & audit log",
          icon: "clipboard-line",
        },
      ],
    });
  }

  return groups;
}
