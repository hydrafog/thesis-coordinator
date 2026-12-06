"use client";

import { useState } from "react";
import { DossierState } from "../../domain/defense-file";

export function useChecklistState() {
  const [activeTab, setActiveTab] = useState<DossierState>(
    DossierState.SUBMITTED,
  );
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(
    null,
  );
  const [feedback, setFeedback] = useState("");
  const [unlockSubmissionId, setUnlockSubmissionId] = useState<string | null>(
    null,
  );
  const [unlockReason, setUnlockReason] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  return {
    activeTab,
    setActiveTab,
    selectedDossierId,
    setSelectedDossierId,
    feedback,
    setFeedback,
    unlockSubmissionId,
    setUnlockSubmissionId,
    unlockReason,
    setUnlockReason,
    unlockError,
    setUnlockError,
    loading,
    setLoading,
    busyItemId,
    setBusyItemId,
    error,
    setError,
    dialogError,
    setDialogError,
  };
}

export type ChecklistState = ReturnType<typeof useChecklistState>;
