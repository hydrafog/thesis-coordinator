"use client";

import { Button } from "@/core/ui/button";
import { DialogActions } from "@/core/ui/dialog";
import type { SupervisedThesisOption } from "../domain/assignment";
import { useDeadlineForm } from "./deadline-form/use-deadline-form";

export interface DeadlineFormProps {
  theses: SupervisedThesisOption[];
  defaultThesisId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface FieldProps {
  value: string;
  onChange: (value: string) => void;
}

function ThesisField({
  theses,
  value,
  onChange,
}: FieldProps & { theses: SupervisedThesisOption[] }) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="milestone-thesis">
        Supervised student
      </label>
      <select
        id="milestone-thesis"
        className="select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      >
        {theses.map((option) => (
          <option key={option.thesisId} value={option.thesisId}>
            {option.studentName} — {option.title}
          </option>
        ))}
      </select>
    </div>
  );
}

function TitleField({ value, onChange }: FieldProps) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="milestone-title">
        Milestone title
      </label>
      <input
        id="milestone-title"
        className="input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Chapter 2 Architecture Draft"
        maxLength={120}
        required
      />
    </div>
  );
}

function DueDateField({ value, onChange }: FieldProps) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="milestone-due">
        Due date
      </label>
      <input
        id="milestone-due"
        className="input"
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      />
    </div>
  );
}

function NotesField({ value, onChange }: FieldProps) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="milestone-description">
        Notes (optional)
      </label>
      <textarea
        id="milestone-description"
        className="textarea"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Expected deliverables or review checklist."
        maxLength={500}
      />
    </div>
  );
}

export function DeadlineForm({
  theses,
  defaultThesisId,
  onSuccess,
  onCancel,
}: DeadlineFormProps) {
  const form = useDeadlineForm({ theses, defaultThesisId, onSuccess });

  return (
    <form className="form-grid" onSubmit={form.handleSubmit} noValidate>
      {theses.length > 1 && (
        <ThesisField
          theses={theses}
          value={form.thesisId}
          onChange={form.setThesisId}
        />
      )}

      <TitleField value={form.title} onChange={form.setTitle} />

      <DueDateField value={form.dueAt} onChange={form.setDueAt} />

      <NotesField value={form.description} onChange={form.setDescription} />

      {form.error && (
        <p role="alert" className="muted">
          {form.error}
        </p>
      )}

      <DialogActions>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={form.isPending}>
          {form.isPending ? "Scheduling..." : "Add milestone"}
        </Button>
      </DialogActions>
    </form>
  );
}
