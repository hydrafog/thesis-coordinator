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
  COORDINATOR: "Advisor",
  COMMITTEE_MEMBER: "Committee member",
  COMMITTEE_PRESIDENT: "Committee chair",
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
  if (roles.includes(UserRole.COORDINATOR)) {
    return ROLE_LABELS.COORDINATOR;
  }
  if (roles.includes(UserRole.COMMITTEE_PRESIDENT)) {
    return ROLE_LABELS.COMMITTEE_PRESIDENT;
  }
  if (roles.includes(UserRole.COMMITTEE_MEMBER)) {
    return ROLE_LABELS.COMMITTEE_MEMBER;
  }
  if (roles.includes(UserRole.STUDENT)) {
    return ROLE_LABELS.STUDENT;
  }
  return "Member";
}

function coordinatorGroups(): NavGroup[] {
  return [
    {
      label: "",
      items: [
        { href: "/overview", label: "Home", icon: "home-4-line" },
        { href: "/students", label: "My Students", icon: "users-line" },
        {
          href: "/coordinator/messages",
          label: "Messages",
          icon: "chat-1-line",
        },
      ],
    },
    {
      label: "End of term",
      items: [
        {
          href: "/coordinator/schedule",
          label: "Defense",
          icon: "calendar-line",
        },
      ],
    },
  ];
}

function studentGroups(isStudent: boolean, isCoordinator: boolean): NavGroup[] {
  const groups: NavGroup[] = [];
  if (isStudent && !isCoordinator) {
    groups.push({
      label: "",
      items: [
        { href: "/supervision", label: "My Thesis", icon: "document-2-line" },
        { href: "/messages", label: "Messages", icon: "chat-1-line" },
      ],
    });
    groups.push({
      label: "End of term",
      items: [
        { href: "/defense", label: "Defense & Grade", icon: "award-line" },
      ],
    });
  } else if (isStudent && isCoordinator) {
    groups.push({
      label: "Student thesis",
      items: [
        { href: "/supervision", label: "My Thesis", icon: "document-2-line" },
        { href: "/messages", label: "Student messages", icon: "chat-1-line" },
        { href: "/defense", label: "Defense & Grade", icon: "award-line" },
      ],
    });
  }
  return groups;
}

function committeeGroups(): NavGroup[] {
  return [
    {
      label: "End of term",
      items: [
        {
          href: "/coordinator/schedule?tab=grading",
          label: "Defense",
          icon: "award-line",
        },
      ],
    },
  ];
}

function staffGroups(): NavGroup[] {
  return [
    {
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
    },
  ];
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

  if (isCoordinator) {
    groups.push(...coordinatorGroups());
  }

  groups.push(...studentGroups(isStudent, isCoordinator));

  if (isCommittee && !isCoordinator) {
    groups.push(...committeeGroups());
  }

  if (isStaff) {
    groups.push(...staffGroups());
  }

  return groups;
}
