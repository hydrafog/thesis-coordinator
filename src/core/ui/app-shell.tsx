"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMenu } from "./account-menu";
import { Button } from "./button";
import { Icon } from "./icon";

export interface ShellNavItem {
  href: string;
  label: string;
  icon: string;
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

  return (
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
                  return (
                    <li key={item.href}>
                      <Link
                        className="nav-link"
                        href={item.href}
                        aria-current={isCurrent ? "page" : undefined}
                        onClick={() => setNavOpen(false)}
                      >
                        <Icon name={item.icon} small />
                        <span>{item.label}</span>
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
          <h1 className="page-title" id="page-title" tabIndex={-1}>
            {title}
          </h1>
        </header>

        <div className="view">{children}</div>
      </div>
    </div>
  );
}
