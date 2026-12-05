"use client";

import React, { useState, useTransition } from "react";
import { Button } from "@/core/ui/button";
import { Dialog, DialogActions } from "@/core/ui/dialog";
import { Icon } from "@/core/ui/icon";
import { decideProposalAction } from "../actions";
import type { ProposalView } from "../domain/proposal";

export interface DecisionPanelProps {
  proposal: ProposalView;
  compact?: boolean;
  onDecided?: () => void;
}

type DecisionType = "APPROVED" | "CHANGES_REQUESTED" | "REJECTED";

const DECISION_META: Record<
  DecisionType,
  { title: string; submitLabel: string; requireReason: boolean }
> = {
  APPROVED: {
    title: "Approve thesis proposal",
    submitLabel: "Confirm approval",
    requireReason: false,
  },
  CHANGES_REQUESTED: {
    title: "Request proposal revisions",
    submitLabel: "Send revision request",
    requireReason: true,
  },
  REJECTED: {
    title: "Reject thesis proposal",
    submitLabel: "Confirm rejection",
    requireReason: true,
  },
};

export function DecisionPanel({
  proposal,
  compact = true,
  onDecided,
}: DecisionPanelProps) {
  const [activeDecision, setActiveDecision] = useState<DecisionType | null>(
    null,
  );
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canDecide =
    proposal.state === "SUBMITTED" || proposal.state === "CHANGES_REQUESTED";

  if (!canDecide) {
    return null;
  }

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

  const meta = activeDecision ? DECISION_META[activeDecision] : null;

  return (
    <>
      <div className="table__actions">
        <Button
          label="Approve"
          variant={compact ? "ghost" : "primary"}
          size="sm"
          iconOnly={compact}
          icon={compact ? <Icon name="check-circle-line" small /> : undefined}
          data-decision="approved"
          onClick={() => openDialog("APPROVED")}
        />
        <Button
          label="Request changes"
          variant={compact ? "ghost" : "secondary"}
          size="sm"
          iconOnly={compact}
          icon={compact ? <Icon name="chat-1-line" small /> : undefined}
          data-decision="changes-requested"
          onClick={() => openDialog("CHANGES_REQUESTED")}
        />
        <Button
          label="Reject"
          variant={compact ? "ghost" : "soft-danger"}
          size="sm"
          iconOnly={compact}
          icon={compact ? <Icon name="close-line" small /> : undefined}
          data-decision="rejected"
          onClick={() => openDialog("REJECTED")}
        />
      </div>

      <Dialog
        open={activeDecision !== null}
        onClose={() => setActiveDecision(null)}
        title={meta?.title ?? "Proposal decision"}
      >
        {meta && (
          <form className="form-grid" onSubmit={handleConfirm}>
            <dl className="kv">
              <div className="kv__row">
                <dt className="kv__key">Student</dt>
                <dd className="kv__value">
                  {proposal.studentName} (Group {proposal.studyGroup})
                </dd>
              </div>
              <div className="kv__row">
                <dt className="kv__key">Topic</dt>
                <dd className="kv__value">{proposal.title}</dd>
              </div>
              <div className="kv__row">
                <dt className="kv__key">Description</dt>
                <dd className="kv__value">{proposal.description}</dd>
              </div>
              <div className="kv__row">
                <dt className="kv__key">Objectives</dt>
                <dd className="kv__value">{proposal.objectives}</dd>
              </div>
            </dl>

            <div className="field">
              <label className="field__label" htmlFor="decision-reason">
                Decision note {meta.requireReason ? "(required)" : "(optional)"}
              </label>
              <textarea
                id="decision-reason"
                className="textarea"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={
                  meta.requireReason
                    ? "Explain what needs revision or why the proposal is rejected."
                    : "Optional welcome note or initial guidance."
                }
                required={meta.requireReason}
              />
            </div>

            {error && (
              <p role="alert" className="feedback feedback--error">
                {error}
              </p>
            )}

            <DialogActions>
              <Button variant="ghost" onClick={() => setActiveDecision(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={activeDecision === "REJECTED" ? "danger" : "primary"}
                disabled={isPending}
              >
                {isPending ? "Saving..." : meta.submitLabel}
              </Button>
            </DialogActions>
          </form>
        )}
      </Dialog>
    </>
  );
}
