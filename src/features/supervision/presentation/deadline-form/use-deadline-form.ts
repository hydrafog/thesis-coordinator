"use client";

import React, { useState, useTransition } from "react";
import { createMilestoneAction } from "../../actions";
import type { SupervisedThesisOption } from "../../domain/assignment";

interface UseDeadlineFormOptions {
  theses: SupervisedThesisOption[];
  defaultThesisId?: string;
  onSuccess?: () => void;
}

export function useDeadlineForm(options: UseDeadlineFormOptions) {
  const { theses, defaultThesisId, onSuccess } = options;
  const [thesisId, setThesisId] = useState(
    defaultThesisId ?? theses[0]?.thesisId ?? "",
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createMilestoneAction({
        thesisId,
        title,
        description,
        dueAt,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setTitle("");
      setDescription("");
      setDueAt("");
      onSuccess?.();
    });
  }

  return {
    thesisId,
    setThesisId,
    title,
    setTitle,
    description,
    setDescription,
    dueAt,
    setDueAt,
    error,
    isPending,
    handleSubmit,
  };
}
