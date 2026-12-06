"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { DEMO_ACCOUNTS, DEMO_LOCAL_PASS } from "@/core/auth/demo-accounts";
import { AppearanceSettings } from "./appearance-controls";
import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { useInspector } from "./inspector";

export interface AccountMenuProps {
  userName: string;
  userEmail: string;
  roleLabel: string;
  demoAuthEnabled: boolean;
  onSignOut: () => Promise<void>;
  onNavigate?: () => void;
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
  const router = useRouter();
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const normalizedEmail = userEmail.trim().toLowerCase();

  async function handleSwitchAccount(targetEmail: string) {
    if (
      switchingEmail !== null ||
      targetEmail.toLowerCase() === normalizedEmail
    ) {
      return;
    }
    setSwitchError(null);
    setSwitchingEmail(targetEmail);
    try {
      const result = await signIn("credentials", {
        email: targetEmail,
        password: DEMO_LOCAL_PASS,
        redirect: false,
        callbackUrl: "/",
      });
      if (!result || result.error) {
        setSwitchError("Could not switch account. Check that it is active.");
        setSwitchingEmail(null);
        return;
      }
      onClose();
      setSwitchingEmail(null);
      router.push("/");
      router.refresh();
    } catch {
      setSwitchError("Account switch failed. Try again.");
      setSwitchingEmail(null);
    }
  }

  return (
    <div className="form-grid">
      <AppearanceSettings compact />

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

      {demoAuthEnabled ? (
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
                  onClick={() => void handleSwitchAccount(account.email)}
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
      ) : null}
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
        <div className="account__identity">
          <Avatar name={userName} size="md" />
          <span className="account__copy">
            <span className="account__name" title={userName}>
              {userName}
            </span>
            <span className="account__role">{roleLabel}</span>
          </span>
        </div>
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
