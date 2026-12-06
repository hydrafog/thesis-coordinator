"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";
import { lockSubmissionAction } from "../../actions";

export function useLockControl(submissionId: string) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleConfirmLock() {
    setBusy(true);
    setError(null);
    const result = await lockSubmissionAction(submissionId);
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setConfirmOpen(false);
    showToast({
      tone: "success",
      message: "Final submission locked and thesis marked as submitted.",
    });
    router.refresh();
  }

  return {
    confirmOpen,
    setConfirmOpen,
    error,
    setError,
    busy,
    handleConfirmLock,
  };
}
