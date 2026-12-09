"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { DEMO_LOCAL_PASS } from "@/core/auth/demo-accounts";
import { resetSocket } from "@/core/events/client";

export function useAccountSwitch(normalizedEmail: string, onClose: () => void) {
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);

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
      resetSocket();
      onClose();
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload resets session state and triggers role home redirect
      window.location.assign("/");
    } catch {
      setSwitchError("Account switch failed. Try again.");
      setSwitchingEmail(null);
    }
  }

  return { switchingEmail, switchError, handleSwitchAccount };
}
