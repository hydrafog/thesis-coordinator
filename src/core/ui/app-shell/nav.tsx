"use client";

import React from "react";
import Link from "next/link";
import { AccountMenu } from "../account-menu";
import { BrandMark, Icon } from "../icon";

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

export interface ShellSidebarProps {
  userName: string;
  userEmail?: string;
  roleLabel: string;
  demoAuthEnabled?: boolean;
  navigation: ShellNavGroup[];
  onSignOut: () => Promise<void>;
  pathname: string;
  onNavigate: () => void;
}

function matchesHref(pathname: string, href: string): boolean {
  const cleanHref = href.split("?")[0] ?? href;
  return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
}

function NavLinkItem({
  item,
  pathname,
  onNavigate,
}: {
  item: ShellNavItem;
  pathname: string;
  onNavigate: () => void;
}) {
  const isCurrent = matchesHref(pathname, item.href);
  const badgeCount =
    typeof item.badge === "number" && item.badge > 0 ? item.badge : null;
  return (
    <li>
      <Link
        className="nav-link"
        href={item.href}
        aria-current={isCurrent ? "page" : undefined}
        onClick={onNavigate}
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
}

function NavSection({
  group,
  pathname,
  onNavigate,
}: {
  group: ShellNavGroup;
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <div className="nav-section">
      {group.label ? (
        <span className="nav-section__label">{group.label}</span>
      ) : null}
      <ul className="nav-list">
        {group.items.map((item) => (
          <NavLinkItem
            key={item.href}
            item={item}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </div>
  );
}

export function Sidebar({
  userName,
  userEmail = "",
  roleLabel,
  demoAuthEnabled = false,
  navigation,
  onSignOut,
  pathname,
  onNavigate,
}: ShellSidebarProps) {
  return (
    <aside className="sidebar" id="app-sidebar" aria-label="Primary navigation">
      <div className="sidebar__top">
        <div className="sidebar__brand">
          <BrandMark />
          <span className="brand-wordmark">Thesara</span>
        </div>
        <nav className="sidebar__scroll" aria-label="Workspace navigation">
          {navigation.map((group) => (
            <NavSection
              key={group.label || "primary"}
              group={group}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </nav>
      </div>

      <AccountMenu
        userName={userName}
        userEmail={userEmail}
        roleLabel={roleLabel}
        demoAuthEnabled={demoAuthEnabled}
        onSignOut={onSignOut}
        onNavigate={onNavigate}
      />
    </aside>
  );
}
