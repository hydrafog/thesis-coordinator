"use client";

import { Button } from "@/core/ui/button";
import { DialogActions } from "@/core/ui/dialog";
import type { ProposalFormState } from "./use-proposal-form";

function ProposalSummaryFields({ form }: { form: ProposalFormState }) {
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor="proposal-title">
          Topic title
        </label>
        <input
          id="proposal-title"
          className="input"
          value={form.title}
          onChange={(event) => form.setTitle(event.target.value)}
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
          value={form.description}
          onChange={(event) => form.setDescription(event.target.value)}
          placeholder="Describe the motivation, research question, and expected outcome."
          maxLength={2000}
          required
        />
      </div>
    </>
  );
}

function ProposalDetailFields({ form }: { form: ProposalFormState }) {
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor="proposal-objectives">
          Key objectives
        </label>
        <textarea
          id="proposal-objectives"
          className="textarea"
          value={form.objectives}
          onChange={(event) => form.setObjectives(event.target.value)}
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
          value={form.technologies}
          onChange={(event) => form.setTechnologies(event.target.value)}
          placeholder="Rust, Raft, Distributed Systems, Benchmarks"
          maxLength={500}
          required
        />
      </div>
    </>
  );
}

export function ProposalFields({ form }: { form: ProposalFormState }) {
  return (
    <>
      <ProposalSummaryFields form={form} />
      <ProposalDetailFields form={form} />
    </>
  );
}

export function ProposalFormActions({
  mode,
  isPending,
  onCancel,
}: {
  mode: "create" | "revise";
  isPending: boolean;
  onCancel?: () => void;
}) {
  return (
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
  );
}
