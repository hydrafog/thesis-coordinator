"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { DEMO_ACCOUNTS, DEMO_LOCAL_PASS } from "@/core/auth/demo-accounts";
import { AccountAppearancePicker } from "./appearance-controls";

export interface AccountMenuProps {
  userName: string;
  userEmail: string;
  roleLabel: string;
  demoAuthEnabled: boolean;
  onSignOut: () => Promise<void>;
  onNavigate?: () => void;
}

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

export function AccountMenu({
  userName,
  userEmail,
  roleLabel,
  demoAuthEnabled,
  onSignOut,
  onNavigate,
}: AccountMenuProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const normalizedEmail = userEmail.trim().toLowerCase();

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (
        containerRef.current &&
        target instanceof Node &&
        !containerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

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
        setSwitchError(
          "Could not switch account. Check that the demo account is active.",
        );
        setSwitchingEmail(null);
        return;
      }
      setOpen(false);
      onNavigate?.();
      setSwitchingEmail(null);
      router.push("/");
      router.refresh();
    } catch {
      setSwitchError("Account switch failed. Please try again.");
      setSwitchingEmail(null);
    }
  }

  return (
    <div className="account" ref={containerRef}>
      <button
        ref={triggerRef}
        className="account__button"
        type="button"
        aria-expanded={open}
        aria-controls="account-menu"
        aria-haspopup="true"
        onClick={() => {
          setSwitchError(null);
          setOpen((prev) => !prev);
        }}
      >
        <span className="person__avatar" aria-hidden="true">
          {getInitials(userName)}
        </span>
        <span className="account__copy">
          <span className="account__name">{userName}</span>
          <small>{roleLabel}</small>
        </span>
      </button>

      <div className="account__menu" id="account-menu" hidden={!open}>
        <p className="account__menu-label">Appearance</p>
        <AccountAppearancePicker />

        {demoAuthEnabled && (
          <>
            <div className="account__divider" role="separator" />
            <p className="account__menu-label">Switch account</p>
            {DEMO_ACCOUNTS.map((account) => {
              const isCurrent = account.email.toLowerCase() === normalizedEmail;
              const isSwitching = switchingEmail === account.email;
              return (
                <button
                  key={account.email}
                  className="btn btn--ghost btn--block account__option"
                  type="button"
                  aria-current={isCurrent ? "true" : undefined}
                  disabled={switchingEmail !== null}
                  onClick={() => handleSwitchAccount(account.email)}
                >
                  <span>{account.label}</span>
                  {(isSwitching || isCurrent) && (
                    <span className="account__option-meta">
                      {isSwitching ? "Switching..." : "Current"}
                    </span>
                  )}
                </button>
              );
            })}
            {switchError && (
              <p className="feedback feedback--error" role="alert">
                {switchError}
              </p>
            )}
          </>
        )}

        <div className="account__divider" role="separator" />
        <p className="account__menu-label">Account</p>
        <Link
          className="btn btn--ghost btn--block account__action"
          href="/onboarding"
          onClick={() => {
            setOpen(false);
            onNavigate?.();
          }}
        >
          Profile &amp; settings
        </Link>
        <form action={onSignOut}>
          <button
            className="btn btn--ghost btn--block account__action"
            type="submit"
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
