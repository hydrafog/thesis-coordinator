"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  roleLabel: string;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`.toUpperCase();
}

export function AppShell({
  userName,
  roleLabel,
  navigation,
  onSignOut,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");

  useEffect(() => {
    document.body.classList.toggle("nav-open", navOpen);
    return () => {
      document.body.classList.remove("nav-open");
    };
  }, [navOpen]);

  const toggleTheme = () => {
    const next = themeMode === "light" ? "dark" : "light";
    setThemeMode(next);
    document.documentElement.setAttribute("data-theme-mode", next);
  };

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

        <div className="account">
          <button
            className="account__button"
            type="button"
            aria-expanded={accountOpen}
            aria-controls="account-menu"
            onClick={() => setAccountOpen((prev) => !prev)}
          >
            <span className="person__avatar" aria-hidden="true">
              {getInitials(userName)}
            </span>
            <span className="account__copy">
              <span className="account__name">{userName}</span>
              <small>{roleLabel}</small>
            </span>
          </button>

          <div
            className="account__menu"
            id="account-menu"
            hidden={!accountOpen}
          >
            <p className="account__menu-label">Account</p>
            <Link
              className="btn btn--ghost btn--block"
              href="/onboarding"
              onClick={() => {
                setAccountOpen(false);
                setNavOpen(false);
              }}
            >
              Profile &amp; settings
            </Link>
            <button
              className="btn btn--ghost btn--block"
              type="button"
              onClick={toggleTheme}
            >
              <Icon
                name={themeMode === "light" ? "moon-line" : "sun-line"}
                small
              />
              <span>{themeMode === "light" ? "Dark mode" : "Light mode"}</span>
            </button>
            <form action={onSignOut}>
              <button className="btn btn--ghost btn--block" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </div>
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
