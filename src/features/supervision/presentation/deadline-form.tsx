"use client";

import React, { useState, useTransition } from "react";
import { Button } from "@/core/ui/button";
import { DialogActions } from "@/core/ui/dialog";
import { createMilestoneAction } from "../actions";
import type { SupervisedThesisOption } from "../domain/assignment";

export interface DeadlineFormProps {
  theses: SupervisedThesisOption[];
  defaultThesisId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function DeadlineForm({
  theses,
  defaultThesisId,
  onSuccess,
  onCancel,
}: DeadlineFormProps) {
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

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      {theses.length > 1 && (
        <div className="field">
          <label className="field__label" htmlFor="milestone-thesis">
            Supervised student
          </label>
          <select
            id="milestone-thesis"
            className="select"
            value={thesisId}
            onChange={(event) => setThesisId(event.target.value)}
            required
          >
            {theses.map((option) => (
              <option key={option.thesisId} value={option.thesisId}>
                {option.studentName} — {option.title}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="milestone-title">
          Milestone title
        </label>
        <input
          id="milestone-title"
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Chapter 2 Architecture Draft"
          maxLength={120}
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="milestone-due">
          Due date
        </label>
        <input
          id="milestone-due"
          className="input"
          type="date"
          value={dueAt}
          onChange={(event) => setDueAt(event.target.value)}
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="milestone-description">
          Notes (optional)
        </label>
        <textarea
          id="milestone-description"
          className="textarea"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Expected deliverables or review checklist."
          maxLength={500}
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
          {isPending ? "Scheduling..." : "Add milestone"}
        </Button>
      </DialogActions>
    </form>
  );
}
