"use client";

import React, { useState, useTransition } from "react";
import { Button } from "@/core/ui/button";
import { DialogActions } from "@/core/ui/dialog";
import { reviseProposalAction, submitProposalAction } from "../actions";

export interface ProposalFormProps {
  mode: "create" | "revise";
  coordinatorId?: string;
  coordinatorName?: string;
  proposalId?: string;
  initialValues?: {
    title: string;
    description: string;
    objectives: string;
    technologies: string;
  };
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function ProposalForm({
  mode,
  coordinatorId,
  coordinatorName,
  proposalId,
  initialValues,
  onSuccess,
  onCancel,
}: ProposalFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [objectives, setObjectives] = useState(initialValues?.objectives ?? "");
  const [technologies, setTechnologies] = useState(
    initialValues?.technologies ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await submitProposalAction({
              coordinatorId,
              title,
              description,
              objectives,
              technologies,
            })
          : await reviseProposalAction({
              proposalId,
              title,
              description,
              objectives,
              technologies,
            });

      if (!result.success) {
        setError(result.error);
        return;
      }
      onSuccess?.();
    });
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      {coordinatorName && (
        <p className="muted">
          Target supervisor: <strong>{coordinatorName}</strong>
        </p>
      )}

      <div className="field">
        <label className="field__label" htmlFor="proposal-title">
          Topic title
        </label>
        <input
          id="proposal-title"
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Deterministic Consensus for Edge Clusters"
          maxLength={180}
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="proposal-description">
          Abstract &amp; problem statement
        </label>
        <textarea
          id="proposal-description"
          className="textarea"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe the motivation, research question, and expected outcome."
          maxLength={2000}
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="proposal-objectives">
          Key objectives
        </label>
        <textarea
          id="proposal-objectives"
          className="textarea"
          value={objectives}
          onChange={(event) => setObjectives(event.target.value)}
          placeholder="List concrete technical milestones and evaluation criteria."
          maxLength={1500}
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="proposal-technologies">
          Keywords &amp; technologies
        </label>
        <input
          id="proposal-technologies"
          className="input"
          value={technologies}
          onChange={(event) => setTechnologies(event.target.value)}
          placeholder="Rust, Raft, Distributed Systems, Benchmarks"
          maxLength={500}
          required
        />
      </div>

      {error && (
        <p role="alert" className="muted">
          {error}
        </p>
      )}

      <DialogActions>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending
            ? "Submitting..."
            : mode === "create"
              ? "Submit proposal"
              : "Submit revision"}
        </Button>
      </DialogActions>
    </form>
  );
}
