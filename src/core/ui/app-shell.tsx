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
  "/onboarding": "Profile & settings",
  "/proposals": "Coordinators & proposals",
  "/supervision": "Thesis supervision",
  "/messages": "Student messages",
  "/defense": "Defense file",
  "/results": "Defense results",
  "/students": "Students & proposals",
  "/review": "Draft review",
  "/coordinator/messages": "Coordinator messages",
  "/coordinator/schedule": "Coordinator defense schedule",
  "/gradebook": "Gradebook",
  "/accounts": "Accounts",
  "/committees": "Committees",
  "/admin/schedule": "Administrator defense schedule",
  "/dossiers": "Defense dossiers",
  "/reports": "Reports & audit log",
};

const ROUTE_SUBTITLES: Record<string, string> = {
  "/onboarding": "Update profile, security, and display preferences.",
  "/proposals": "Select a coordinator and submit a thesis proposal.",
  "/supervision": "Manage thesis drafts, milestones, and coordinator feedback.",
  "/messages": "Direct messages with thesis coordinators.",
  "/defense": "Complete checklist items and upload the final defense dossier.",
  "/results": "Final grades and defense outcome.",
  "/students": "Review proposals and track student progress.",
  "/review": "Evaluate submitted drafts and record revision feedback.",
  "/coordinator/messages": "Direct messages with students and coordinators.",
  "/coordinator/schedule": "Track defense dates and assigned committees.",
  "/gradebook": "Review committee grades and confirm defense outcomes.",
  "/accounts": "Update user roles, status, and access.",
  "/committees": "Create defense committees and assign members.",
  "/admin/schedule": "Schedule thesis defenses across coordinators.",
  "/dossiers": "Review dossiers and record defense decisions.",
  "/reports": "Export defense reports and inspect the audit log.",
};

const ROLE_OVERVIEWS: Record<string, { title: string; subtitle: string }> = {
  Student: {
    title: "Student overview",
    subtitle: "Track thesis topic, coordinator, and milestones.",
  },
  Coordinator: {
    title: "Coordinator overview",
    subtitle:
      "Track supervised students, draft reviews, and pending decisions.",
  },
  Administrator: {
    title: "Administrator overview",
    subtitle:
      "Track pending verifications, dossiers, and unscheduled defenses.",
  },
  Secretary: {
    title: "Administrator overview",
    subtitle:
      "Track pending verifications, dossiers, and unscheduled defenses.",
  },
};

function resolveHeading(pathname: string, roleLabel: string) {
  if (pathname === "/overview") {
    const overview = ROLE_OVERVIEWS[roleLabel] ?? {
      title: "Committee overview",
      subtitle: "Track assigned defenses and open grading sessions.",
    };
    return overview;
  }
  return {
    title: ROUTE_TITLES[pathname] ?? "Thesis Coordinator",
    subtitle: ROUTE_SUBTITLES[pathname],
  };
}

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

  const { title, subtitle } = resolveHeading(pathname, roleLabel);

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
