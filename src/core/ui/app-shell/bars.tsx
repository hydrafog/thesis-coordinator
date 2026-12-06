"use client";

import React from "react";
import { Button } from "../button";
import { BrandMark, Icon } from "../icon";
import {
  InspectorDrawer,
  type InspectorPayload,
  type TopbarTriggerItem,
} from "../inspector";

export function MobileBar({
  navOpen,
  firstTrigger,
  onToggleNav,
}: {
  navOpen: boolean;
  firstTrigger: TopbarTriggerItem | null;
  onToggleNav: () => void;
}) {
  return (
    <div className="mobile-bar">
      <Button
        label="Menu"
        variant="ghost"
        icon={<Icon name="menu-line" small />}
        aria-controls="app-sidebar"
        aria-expanded={navOpen}
        onClick={onToggleNav}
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
  );
}

function Topbar({
  title,
  subtitle,
  triggers,
  primaryAction,
  active,
}: {
  title: string;
  subtitle: string;
  triggers: TopbarTriggerItem[];
  primaryAction: React.ReactNode;
  active: InspectorPayload | null;
}) {
  const hasActions = triggers.length > 0 || Boolean(primaryAction);
  return (
    <header className="topbar">
      <div className="topbar__heading">
        {subtitle ? <div className="topbar__sub">{subtitle}</div> : null}
        <h1 className="page-title" id="page-title" tabIndex={-1}>
          {title}
        </h1>
      </div>
      {hasActions ? (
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
          {primaryAction}
        </div>
      ) : null}
    </header>
  );
}

export function ShellMain({
  title,
  subtitle,
  triggers,
  primaryAction,
  active,
  children,
}: {
  title: string;
  subtitle: string;
  triggers: TopbarTriggerItem[];
  primaryAction: React.ReactNode;
  active: InspectorPayload | null;
  children: React.ReactNode;
}) {
  return (
    <div className="main">
      <Topbar
        title={title}
        subtitle={subtitle}
        triggers={triggers}
        primaryAction={primaryAction}
        active={active}
      />

      <div className="workspace-stage" data-inspector-open={active !== null}>
        <div className="view">{children}</div>
        <InspectorDrawer />
      </div>
    </div>
  );
}
