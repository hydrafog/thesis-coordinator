"use client";

import { Button } from "@/core/ui/button";
import { MAX_ANNOTATIONS, REVIEW_DECISIONS } from "../../domain/review";
import type { AnnotationDraft } from "./use-chapter-annotator";

const DECISION_LABELS: Record<(typeof REVIEW_DECISIONS)[number], string> = {
  APPROVED: "Approve",
  CHANGES_REQUESTED: "Request changes",
  REJECTED: "Reject",
};

export function DecisionFieldset({
  submissionId,
  version,
  decision,
  onChange,
}: {
  submissionId: string;
  version: number;
  decision: (typeof REVIEW_DECISIONS)[number];
  onChange: (value: (typeof REVIEW_DECISIONS)[number]) => void;
}) {
  return (
    <fieldset className="field">
      <legend className="field__label">Decision for version {version}</legend>
      <div className="choice-group">
        {REVIEW_DECISIONS.map((value) => (
          <label key={value} className="choice">
            <input
              type="radio"
              name={`decision-${submissionId}`}
              checked={decision === value}
              onChange={() => onChange(value)}
            />
            <span className="choice__label">{DECISION_LABELS[value]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FeedbackField({
  submissionId,
  comments,
  onChange,
}: {
  submissionId: string;
  comments: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="field">
      <label className="field__label" htmlFor={`comments-${submissionId}`}>
        Feedback
      </label>
      <textarea
        className="textarea"
        id={`comments-${submissionId}`}
        maxLength={800}
        value={comments}
        onChange={(event) => onChange(event.target.value)}
        placeholder="What should the student revise?"
      />
    </div>
  );
}

interface AnnotationFieldsProps {
  entry: AnnotationDraft;
  onChange: (patch: Partial<AnnotationDraft>) => void;
}

function AnnotationLocationFields({
  entry,
  index,
  onChange,
}: AnnotationFieldsProps & { index: number }) {
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor={`chapter-${entry.key}`}>
          Annotation {index + 1}: chapter
        </label>
        <input
          className="input"
          id={`chapter-${entry.key}`}
          maxLength={80}
          value={entry.chapter}
          onChange={(event) => onChange({ chapter: event.target.value })}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`page-${entry.key}`}>
          Page
        </label>
        <input
          className="input"
          id={`page-${entry.key}`}
          type="number"
          min={1}
          value={entry.page}
          onChange={(event) => onChange({ page: event.target.value })}
        />
      </div>
    </>
  );
}

function AnnotationTextFields({ entry, onChange }: AnnotationFieldsProps) {
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor={`quote-${entry.key}`}>
          Quoted passage
        </label>
        <input
          className="input"
          id={`quote-${entry.key}`}
          maxLength={300}
          value={entry.quote}
          onChange={(event) => onChange({ quote: event.target.value })}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`note-${entry.key}`}>
          Comment
        </label>
        <textarea
          className="textarea"
          id={`note-${entry.key}`}
          maxLength={800}
          value={entry.comment}
          onChange={(event) => onChange({ comment: event.target.value })}
        />
      </div>
    </>
  );
}

export function AnnotationRow({
  entry,
  index,
  onChange,
  onRemove,
}: AnnotationFieldsProps & { index: number; onRemove: () => void }) {
  return (
    <div className="form-grid">
      <AnnotationLocationFields
        entry={entry}
        index={index}
        onChange={onChange}
      />
      <AnnotationTextFields entry={entry} onChange={onChange} />
      <div>
        <Button size="sm" variant="ghost" onClick={onRemove}>
          Remove annotation
        </Button>
      </div>
    </div>
  );
}

export function AnnotatorActions({
  annotationCount,
  busy,
  onAdd,
}: {
  annotationCount: number;
  busy: boolean;
  onAdd: () => void;
}) {
  return (
    <div className="cluster">
      <Button
        size="sm"
        disabled={annotationCount >= MAX_ANNOTATIONS}
        onClick={onAdd}
      >
        Add Chapter Annotation
      </Button>
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? "Saving..." : "Save review"}
      </Button>
    </div>
  );
}
