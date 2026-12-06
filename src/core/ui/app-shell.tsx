"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MobileBar, ShellMain } from "./app-shell/bars";
import {
  Sidebar,
  type ShellNavGroup,
  type ShellNavItem,
} from "./app-shell/nav";
import { InspectorProvider, useInspector } from "./inspector";
import { ToastProvider } from "./toast";

export type { ShellNavGroup, ShellNavItem };

export interface AppShellProps {
  userName: string;
  userEmail?: string;
  roleLabel: string;
  demoAuthEnabled?: boolean;
  navigation: ShellNavGroup[];
  onSignOut: () => Promise<void>;
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<string, string> = {
  "/overview": "Home",
  "/onboarding": "Profile & settings",
  "/proposals": "Find an Advisor",
  "/supervision": "My Thesis",
  "/messages": "Messages",
  "/defense": "Defense & Grade",
  "/students": "My Students",
  "/coordinator/messages": "Messages",
  "/coordinator/schedule": "Defense",
  "/accounts": "Accounts",
  "/committees": "Committees",
  "/admin/schedule": "Defense schedule",
  "/dossiers": "Defense dossiers",
  "/reports": "Reports & audit log",
};

const ROUTE_SUBTITLES: Record<string, string> = {
  "/overview": "Pending topic requests and upcoming student deadlines",
  "/onboarding": "Account details, verification, and display preferences",
  "/proposals": "Choose an advisor with open student spots",
  "/supervision": "Thesis milestones, drafts, and advisor feedback",
  "/messages": "Direct messages with your advisor",
  "/defense": "Required final items, defense slot, and final grade",
  "/students":
    "Topic requests, active students, chapter feedback, and deadlines",
  "/coordinator/messages": "Private supervision messages with your students",
  "/coordinator/schedule": "End-of-term defense schedule and committee grading",
  "/accounts": "User accounts, roles, and access status",
  "/committees": "Examination committees and faculty assignments",
  "/admin/schedule": "20-minute defense sessions and room assignments",
  "/dossiers": "Defense dossier review and verification",
  "/reports": "Lifecycle counts, exports, and audit log",
};

function useBodyNavOpenClass(navOpen: boolean) {
  useEffect(() => {
    document.body.classList.toggle("nav-open", navOpen);
    return () => {
      document.body.classList.remove("nav-open");
    };
  }, [navOpen]);
}

function useCloseInspectorOnRouteChange(
  pathname: string,
  closeInspector: () => void,
) {
  useEffect(() => {
    closeInspector();
  }, [pathname, closeInspector]);
}

function AppShellInner({ children, ...sidebarProps }: AppShellProps) {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const { active, triggers, primaryAction, subtitleOverride, closeInspector } =
    useInspector();

  useBodyNavOpenClass(navOpen);
  useCloseInspectorOnRouteChange(pathname, closeInspector);

  const title = ROUTE_TITLES[pathname] ?? "Thesara";
  const subtitle = subtitleOverride ?? ROUTE_SUBTITLES[pathname] ?? "";
  const firstTrigger = triggers[0] ?? null;

  return (
    <div className="app">
      <MobileBar
        navOpen={navOpen}
        firstTrigger={firstTrigger}
        onToggleNav={() => setNavOpen((prev) => !prev)}
      />

      <Sidebar
        {...sidebarProps}
        pathname={pathname}
        onNavigate={() => setNavOpen(false)}
      />

      <div
        className="nav-backdrop"
        aria-hidden="true"
        onClick={() => setNavOpen(false)}
      />

      <ShellMain
        title={title}
        subtitle={subtitle}
        triggers={triggers}
        primaryAction={primaryAction}
        active={active}
      >
        {children}
      </ShellMain>
    </div>
  );
}

export function AppShell(props: AppShellProps) {
  return (
    <ToastProvider>
      <InspectorProvider>
        <AppShellInner {...props} />
      </InspectorProvider>
    </ToastProvider>
  );
}
