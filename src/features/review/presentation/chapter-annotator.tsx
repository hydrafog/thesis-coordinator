"use client";

import {
  AnnotationRow,
  AnnotatorActions,
  DecisionFieldset,
  FeedbackField,
} from "./chapter-annotator/parts";
import { useChapterAnnotator } from "./chapter-annotator/use-chapter-annotator";

export interface ChapterAnnotatorProps {
  submissionId: string;
  version: number;
}

export function ChapterAnnotator({
  submissionId,
  version,
}: ChapterAnnotatorProps) {
  const form = useChapterAnnotator(submissionId, version);

  return (
    <form className="form-grid" onSubmit={form.handleSubmit} noValidate>
      <DecisionFieldset
        submissionId={submissionId}
        version={version}
        decision={form.decision}
        onChange={form.setDecision}
      />

      <FeedbackField
        submissionId={submissionId}
        comments={form.comments}
        onChange={form.setComments}
      />

      {form.annotations.map((entry, index) => (
        <AnnotationRow
          key={entry.key}
          entry={entry}
          index={index}
          onChange={(patch) => form.updateAnnotation(entry.key, patch)}
          onRemove={() => form.removeAnnotation(entry.key)}
        />
      ))}

      {form.error && (
        <p className="feedback feedback--error" role="alert">
          {form.error}
        </p>
      )}
      <AnnotatorActions
        annotationCount={form.annotations.length}
        busy={form.busy}
        onAdd={form.addAnnotation}
      />
    </form>
  );
}
