"use client";

import React, { useState, useTransition } from "react";
import { decideProposalAction } from "../../actions";
import type { ProposalView } from "../../domain/proposal";
import type { DecisionType } from "./meta";

export function useDecisionPanel(
  proposal: ProposalView,
  onDecided: (() => void) | undefined,
) {
  const [activeDecision, setActiveDecision] = useState<DecisionType | null>(
    null,
  );
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function openDialog(decision: DecisionType) {
    setActiveDecision(decision);
    setReason("");
    setError(null);
  }

  function handleConfirm(event: React.FormEvent) {
    event.preventDefault();
    if (!activeDecision) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await decideProposalAction({
        proposalId: proposal.id,
        decision: activeDecision,
        reason,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setActiveDecision(null);
      onDecided?.();
    });
  }

  return {
    activeDecision,
    reason,
    setReason,
    error,
    isPending,
    setActiveDecision,
    openDialog,
    handleConfirm,
  };
}
