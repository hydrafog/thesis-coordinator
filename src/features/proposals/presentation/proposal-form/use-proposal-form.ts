"use client";

import React, { useState, useTransition } from "react";
import { reviseProposalAction, submitProposalAction } from "../../actions";

export interface ProposalFormValues {
  title: string;
  description: string;
  objectives: string;
  technologies: string;
}

interface ProposalFormOptions {
  mode: "create" | "revise";
  coordinatorId?: string;
  proposalId?: string;
  initialValues?: ProposalFormValues;
  onSuccess?: () => void;
}

async function sendProposal(
  options: ProposalFormOptions,
  values: ProposalFormValues,
) {
  const { title, description, objectives, technologies } = values;
  return options.mode === "create"
    ? await submitProposalAction({
        coordinatorId: options.coordinatorId,
        title,
        description,
        objectives,
        technologies,
      })
    : await reviseProposalAction({
        proposalId: options.proposalId,
        title,
        description,
        objectives,
        technologies,
      });
}

export function useProposalForm(options: ProposalFormOptions) {
  const { initialValues, onSuccess } = options;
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
      const result = await sendProposal(options, {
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

  return {
    title,
    setTitle,
    description,
    setDescription,
    objectives,
    setObjectives,
    technologies,
    setTechnologies,
    error,
    isPending,
    handleSubmit,
  };
}

export type ProposalFormState = ReturnType<typeof useProposalForm>;
