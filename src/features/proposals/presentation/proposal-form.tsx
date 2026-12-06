"use client";

import { ProposalFields, ProposalFormActions } from "./proposal-form/parts";
import {
  useProposalForm,
  type ProposalFormValues,
} from "./proposal-form/use-proposal-form";

export interface ProposalFormProps {
  mode: "create" | "revise";
  coordinatorId?: string;
  coordinatorName?: string;
  proposalId?: string;
  initialValues?: ProposalFormValues;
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
  const form = useProposalForm({
    mode,
    coordinatorId,
    proposalId,
    initialValues,
    onSuccess,
  });

  return (
    <form className="form-grid" onSubmit={form.handleSubmit} noValidate>
      {coordinatorName && (
        <p className="muted">
          Target supervisor: <strong>{coordinatorName}</strong>
        </p>
      )}

      <ProposalFields form={form} />

      {form.error && (
        <p role="alert" className="muted">
          {form.error}
        </p>
      )}

      <ProposalFormActions
        mode={mode}
        isPending={form.isPending}
        onCancel={onCancel}
      />
    </form>
  );
}
