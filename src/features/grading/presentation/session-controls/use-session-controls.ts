"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";
import { closeGradingSessionAction } from "../../actions";

export function useSessionControls(
  gradingSessionId: string,
  onSessionClosed: (() => void) | undefined,
) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmClose = async () => {
    setError(null);
    setLoading(true);

    try {
      const res = await closeGradingSessionAction(gradingSessionId);
      if (!res.success) {
        setError(res.error || "Failed to close session.");
      } else {
        setConfirmOpen(false);
        showToast({
          tone: "success",
          message: "Grading finalized and official defense minutes generated.",
        });
        onSessionClosed?.();
        router.refresh();
      }
    } catch {
      setError("Unable to close grading session. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const openConfirm = () => {
    setError(null);
    setConfirmOpen(true);
  };

  return {
    confirmOpen,
    setConfirmOpen,
    loading,
    error,
    handleConfirmClose,
    openConfirm,
  };
}
