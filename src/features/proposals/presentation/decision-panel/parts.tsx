"use client";

import React from "react";
import { Button } from "@/core/ui/button";
import { DialogActions } from "@/core/ui/dialog";
import { Icon } from "@/core/ui/icon";
import type { ProposalView } from "../../domain/proposal";
import type { DecisionMeta, DecisionType } from "./meta";

export function DecisionButtons({
  compact,
  canRequestChanges = true,
  onOpen,
}: {
  compact: boolean;
  canRequestChanges?: boolean;
  onOpen: (decision: DecisionType) => void;
}) {
  return (
    <div className="cluster">
      <Button
        label="Approve"
        variant={compact ? "ghost" : "primary"}
        size="sm"
        iconOnly={compact}
        icon={compact ? <Icon name="check-circle-line" small /> : undefined}
        data-decision="approved"
        onClick={() => onOpen("APPROVED")}
      />
      {canRequestChanges && (
        <Button
          label="Ask for edits"
          variant={compact ? "ghost" : "secondary"}
          size="sm"
          iconOnly={compact}
          icon={compact ? <Icon name="chat-1-line" small /> : undefined}
          data-decision="changes-requested"
          onClick={() => onOpen("CHANGES_REQUESTED")}
        />
      )}
      <Button
        label="Reject"
        variant={compact ? "ghost" : "soft-danger"}
        size="sm"
        iconOnly={compact}
        icon={compact ? <Icon name="close-line" small /> : undefined}
        data-decision="rejected"
        onClick={() => onOpen("REJECTED")}
      />
    </div>
  );
}

function DecisionSummary({ proposal }: { proposal: ProposalView }) {
  return (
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
  );
}

function DecisionNoteField({
  meta,
  reason,
  onReasonChange,
}: {
  meta: DecisionMeta;
  reason: string;
  onReasonChange: (value: string) => void;
}) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="decision-reason">
        Decision note {meta.requireReason ? "(required)" : "(optional)"}
      </label>
      <textarea
        id="decision-reason"
        className="textarea"
        value={reason}
        onChange={(event) => onReasonChange(event.target.value)}
        placeholder={
          meta.requireReason
            ? "Explain what needs revision or why the proposal is rejected."
            : "Optional welcome note or initial guidance."
        }
        required={meta.requireReason}
      />
    </div>
  );
}

export interface DecisionFormProps {
  proposal: ProposalView;
  meta: DecisionMeta;
  activeDecision: DecisionType | null;
  reason: string;
  error: string | null;
  isPending: boolean;
  onReasonChange: (value: string) => void;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
}

export function DecisionForm({
  proposal,
  meta,
  activeDecision,
  reason,
  error,
  isPending,
  onReasonChange,
  onSubmit,
  onCancel,
}: DecisionFormProps) {
  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <DecisionSummary proposal={proposal} />

      <DecisionNoteField
        meta={meta}
        reason={reason}
        onReasonChange={onReasonChange}
      />

      {error && (
        <p role="alert" className="feedback feedback--error">
          {error}
        </p>
      )}

      <DialogActions>
        <Button variant="ghost" onClick={onCancel}>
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
  );
}
