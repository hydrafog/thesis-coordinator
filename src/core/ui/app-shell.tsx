"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMenu } from "./account-menu";
import { Button } from "./button";
import { Icon } from "./icon";
import { ToastProvider } from "./toast";

export interface ShellNavItem {
  href: string;
  label: string;
  icon: string;
  badge?: number;
}

export interface ShellNavGroup {
  label: string;
  items: ShellNavItem[];
}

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
  "/overview": "Overview",
  "/onboarding": "Profile & settings",
  "/proposals": "Coordinators & proposals",
  "/supervision": "My thesis",
  "/messages": "Messages",
  "/defense": "Defense file",
  "/results": "Results",
  "/students": "Students & proposals",
  "/review": "Draft review",
  "/coordinator/messages": "Messages",
  "/coordinator/schedule": "Defense schedule",
  "/gradebook": "Gradebook",
  "/accounts": "Accounts",
  "/committees": "Committees",
  "/admin/schedule": "Defense schedule",
  "/dossiers": "Defense dossiers",
  "/reports": "Reports",
};

const ROUTE_SUBTITLES: Record<string, string> = {
  "/overview":
    "See your current status, pending items, and the next action to take.",
  "/onboarding":
    "Complete your academic profile and personalize appearance settings.",
  "/proposals":
    "Browse available supervisors, submit a topic proposal, or revise feedback.",
  "/supervision":
    "Track thesis milestones, upload draft versions, and review supervisor feedback.",
  "/messages": "Exchange private supervision messages and files.",
  "/defense":
    "Complete your defense dossier, submit for verification, and track your slot.",
  "/results":
    "Follow committee grading progress and view your finalized defense grade.",
  "/students":
    "Decide topic proposals, monitor supervised students, and manage milestones.",
  "/review":
    "Review latest student drafts, run similarity checks, and lock approved theses.",
  "/coordinator/messages":
    "Message your supervised students and share supervision files.",
  "/coordinator/schedule":
    "Inspect upcoming defense slots for your students and committees.",
  "/gradebook":
    "Enter committee scores, monitor live averages, and finalize defense minutes.",
  "/accounts": "Search users, verify email status, and manage role access.",
  "/committees":
    "Create examination committees, assign presidents, and manage membership.",
  "/admin/schedule":
    "Schedule 20-minute defense slots for verified theses and resolve conflicts.",
  "/dossiers":
    "Verify submitted defense dossiers, inspect documents, or return for corrections.",
  "/reports":
    "Monitor thesis pipeline metrics, export official lists, and inspect audit logs.",
};

export function AppShell({
  userName,
  userEmail = "",
  roleLabel,
  demoAuthEnabled = false,
  navigation,
  onSignOut,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("nav-open", navOpen);
    return () => {
      document.body.classList.remove("nav-open");
    };
  }, [navOpen]);

  const title = ROUTE_TITLES[pathname] ?? "Thesis Coordinator";
  const subtitle = ROUTE_SUBTITLES[pathname];

  return (
    <ToastProvider>
      <div className="app">
        <aside
          className="sidebar"
          id="app-sidebar"
          aria-label="Primary navigation"
        >
          <div className="sidebar__brand">Thesis Coordinator</div>
          <div className="sidebar__scroll">
            {navigation.map((group) => (
              <section className="nav-group" key={group.label}>
                <h2 className="nav-heading">{group.label}</h2>
                <ul className="nav-list">
                  {group.items.map((item) => {
                    const isCurrent =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                    const badgeCount =
                      typeof item.badge === "number" && item.badge > 0
                        ? item.badge
                        : null;
                    return (
                      <li key={item.href}>
                        <Link
                          className="nav-link"
                          href={item.href}
                          aria-current={isCurrent ? "page" : undefined}
                          onClick={() => setNavOpen(false)}
                        >
                          <Icon name={item.icon} small />
                          <span className="nav-link__label">{item.label}</span>
                          {badgeCount !== null ? (
                            <span
                              className="nav-link__badge"
                              aria-label={`${badgeCount} pending`}
                            >
                              {badgeCount > 99 ? "99+" : badgeCount}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          <AccountMenu
            userName={userName}
            userEmail={userEmail}
            roleLabel={roleLabel}
            demoAuthEnabled={demoAuthEnabled}
            onSignOut={onSignOut}
            onNavigate={() => setNavOpen(false)}
          />
        </aside>

        <div
          className="nav-backdrop"
          aria-hidden="true"
          onClick={() => setNavOpen(false)}
        />

        <div className="main">
          <header className="topbar">
            <Button
              label="Open navigation"
              variant="ghost"
              className="nav-toggle"
              iconOnly
              icon={<Icon name="menu-line" />}
              aria-controls="app-sidebar"
              aria-expanded={navOpen}
              onClick={() => setNavOpen((prev) => !prev)}
            />
            <div className="topbar__heading">
              <h1 className="page-title" id="page-title" tabIndex={-1}>
                {title}
              </h1>
              {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
            </div>
          </header>

          <div className="view">{children}</div>
        </div>
      </div>
    </ToastProvider>
  );
}
