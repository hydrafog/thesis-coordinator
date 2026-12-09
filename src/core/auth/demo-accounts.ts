export interface DemoAccount {
  readonly label: string;
  readonly roleHint: string;
  readonly email: string;
}

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    label: "Student",
    roleHint: "Student",
    email: "student@student.univ.edu",
  },
  {
    label: "Liam (Active)",
    roleHint: "Student (Active)",
    email: "liam@student.univ.edu",
  },
  {
    label: "Coordinator",
    roleHint: "Coordinator",
    email: "coordinator@univ.edu",
  },
  {
    label: "President",
    roleHint: "Committee President",
    email: "president@univ.edu",
  },
  {
    label: "Turing (Member)",
    roleHint: "Committee (Turing)",
    email: "turing@univ.edu",
  },
  {
    label: "Sarah (Member)",
    roleHint: "Committee (Sarah)",
    email: "sarah@univ.edu",
  },
  {
    label: "Admin",
    roleHint: "Administrator",
    email: "admin@univ.edu",
  },
] as const;

export const DEMO_LOCAL_PASS = "demo123";
