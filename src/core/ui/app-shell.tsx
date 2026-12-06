"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMenu } from "./account-menu";
import { Button } from "./button";
import { BrandMark, Icon } from "./icon";
import { InspectorDrawer, InspectorProvider, useInspector } from "./inspector";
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
  "/overview": "Supervision overview",
  "/onboarding": "Account & verification",
  "/proposals": "Thesis advisors",
  "/supervision": "Thesis supervision",
  "/messages": "Advisor conversation",
  "/defense": "End of term",
  "/students": "Supervision & feedback",
  "/coordinator/messages": "Student conversations",
  "/coordinator/schedule": "End of term",
  "/accounts": "Administration",
  "/committees": "Administration",
  "/admin/schedule": "Administration",
  "/dossiers": "Administration",
  "/reports": "Administration",
};

function matchesHref(pathname: string, href: string): boolean {
  const cleanHref = href.split("?")[0] ?? href;
  return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
}

function AppShellInner({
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
  const { active, triggers, closeInspector } = useInspector();

  useEffect(() => {
    document.body.classList.toggle("nav-open", navOpen);
    return () => {
      document.body.classList.remove("nav-open");
    };
  }, [navOpen]);

  useEffect(() => {
    closeInspector();
  }, [pathname, closeInspector]);

  const title = ROUTE_TITLES[pathname] ?? "Thesara";
  const subtitle = ROUTE_SUBTITLES[pathname] ?? "";
  const firstTrigger = triggers[0] ?? null;

  return (
    <div className="app">
      <div className="mobile-bar">
        <Button
          label="Menu"
          variant="ghost"
          icon={<Icon name="menu-line" small />}
          aria-controls="app-sidebar"
          aria-expanded={navOpen}
          onClick={() => setNavOpen((prev) => !prev)}
        />
        <span className="mobile-bar__brand">
          <BrandMark />
          <span>Thesara</span>
        </span>
        {firstTrigger ? (
          <Button
            label={firstTrigger.label}
            variant="tonal"
            icon={<Icon name={firstTrigger.icon} small />}
            onClick={firstTrigger.onSelect}
          />
        ) : (
          <span aria-hidden="true" />
        )}
      </div>

      <aside
        className="sidebar"
        id="app-sidebar"
        aria-label="Primary navigation"
      >
        <div className="sidebar__top">
          <div className="sidebar__brand">
            <BrandMark />
            <span className="brand-wordmark">Thesara</span>
          </div>
          <nav className="sidebar__scroll" aria-label="Workspace navigation">
            {navigation.map((group) => (
              <div className="nav-section" key={group.label || "primary"}>
                {group.label ? (
                  <span className="nav-section__label">{group.label}</span>
                ) : null}
                <ul className="nav-list">
                  {group.items.map((item) => {
                    const isCurrent = matchesHref(pathname, item.href);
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
              </div>
            ))}
          </nav>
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
          <div className="topbar__heading">
            {subtitle ? <div className="topbar__sub">{subtitle}</div> : null}
            <h1 className="page-title" id="page-title" tabIndex={-1}>
              {title}
            </h1>
          </div>
          {triggers.length > 0 ? (
            <div className="topbar__actions">
              {triggers.map((item) => {
                const expanded = active?.id === item.id;
                return (
                  <button
                    key={item.id}
                    className="btn topbar__trigger"
                    type="button"
                    aria-controls="context-inspector"
                    aria-expanded={expanded}
                    onClick={item.onSelect}
                  >
                    <Icon name={item.icon} small />
                    <span>{item.label}</span>
                    {item.dot ? (
                      <span className="notif-dot" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </header>

        <div className="workspace-stage" data-inspector-open={active !== null}>
          <div className="view">{children}</div>
          <InspectorDrawer />
        </div>
      </div>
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
