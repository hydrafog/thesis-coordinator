"use client";

import React from "react";
import Link from "next/link";
import { DEMO_ACCOUNTS } from "@/core/auth/demo-accounts";
import { AppearanceSettings } from "./appearance-controls";
import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { useInspector } from "./inspector";
import { useAccountSwitch } from "./account-menu/use-switch";

export interface AccountMenuProps {
  userName: string;
  userEmail: string;
  roleLabel: string;
  demoAuthEnabled: boolean;
  onSignOut: () => Promise<void>;
  onNavigate?: () => void;
}

function AccountProfileField({
  onSignOut,
  onClose,
}: {
  onSignOut: () => Promise<void>;
  onClose: () => void;
}) {
  return (
    <div className="field">
      <span className="field__label">Account &amp; profile</span>
      <div className="cluster">
        <Link className="btn btn--sm" href="/onboarding" onClick={onClose}>
          Edit profile &amp; verification
        </Link>
        <form action={onSignOut}>
          <button className="btn btn--sm btn--ghost" type="submit">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

function DemoRoleField({
  normalizedEmail,
  switchingEmail,
  switchError,
  onSwitch,
}: {
  normalizedEmail: string;
  switchingEmail: string | null;
  switchError: string | null;
  onSwitch: (targetEmail: string) => Promise<void>;
}) {
  return (
    <div className="field">
      <span className="field__label">Demo preview role</span>
      <div className="cluster">
        {DEMO_ACCOUNTS.map((account) => {
          const isCurrent = account.email.toLowerCase() === normalizedEmail;
          const isSwitching = switchingEmail === account.email;
          return (
            <button
              key={account.email}
              className={`btn btn--sm${isCurrent ? " btn--tonal" : ""}`}
              type="button"
              aria-pressed={isCurrent}
              disabled={switchingEmail !== null}
              onClick={() => void onSwitch(account.email)}
            >
              {isSwitching ? "Switching..." : account.label}
            </button>
          );
        })}
      </div>
      {switchError ? (
        <p className="feedback feedback--error" role="alert">
          {switchError}
        </p>
      ) : null}
    </div>
  );
}

export function SettingsInspectorContent({
  userEmail,
  demoAuthEnabled,
  onSignOut,
  onClose,
}: {
  userEmail: string;
  demoAuthEnabled: boolean;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}) {
  const normalizedEmail = userEmail.trim().toLowerCase();
  const { switchingEmail, switchError, handleSwitchAccount } = useAccountSwitch(
    normalizedEmail,
    onClose,
  );

  return (
    <div className="form-grid">
      <AppearanceSettings compact />

      <AccountProfileField onSignOut={onSignOut} onClose={onClose} />

      {demoAuthEnabled ? (
        <DemoRoleField
          normalizedEmail={normalizedEmail}
          switchingEmail={switchingEmail}
          switchError={switchError}
          onSwitch={handleSwitchAccount}
        />
      ) : null}
    </div>
  );
}

function AccountIdentity({
  userName,
  roleLabel,
}: {
  userName: string;
  roleLabel: string;
}) {
  return (
    <div className="account__identity">
      <Avatar name={userName} size="md" />
      <span className="account__copy">
        <span className="account__name" title={userName}>
          {userName}
        </span>
        <span className="account__role">{roleLabel}</span>
      </span>
    </div>
  );
}

export function AccountMenu({
  userName,
  userEmail,
  roleLabel,
  demoAuthEnabled,
  onSignOut,
  onNavigate,
}: AccountMenuProps) {
  const { active, toggleInspector, closeInspector } = useInspector();
  const settingsOpen = active?.id === "settings";

  function handleToggleSettings() {
    onNavigate?.();
    toggleInspector({
      id: "settings",
      title: "Settings",
      subtitle: "Saved automatically on this device",
      body: (
        <SettingsInspectorContent
          userEmail={userEmail}
          demoAuthEnabled={demoAuthEnabled}
          onSignOut={onSignOut}
          onClose={closeInspector}
        />
      ),
    });
  }

  return (
    <div className="account">
      <div className="account__card">
        <AccountIdentity userName={userName} roleLabel={roleLabel} />
        <button
          className="account__settings"
          type="button"
          aria-label="Settings"
          title="Settings"
          aria-controls="context-inspector"
          aria-expanded={settingsOpen}
          onClick={handleToggleSettings}
        >
          <Icon name="settings-1-line" small />
        </button>
      </div>
    </div>
  );
}
