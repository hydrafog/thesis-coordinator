"use client";

import { Button } from "@/core/ui/button";
import { useUploadForm } from "./upload-form/use-upload-form";

export interface UploadFormProps {
  thesisId: string;
  submissionId?: string;
  milestones: Array<{ id: string; title: string }>;
  maxBytes: number;
  onSuccess?: () => void;
}

function DraftDetailFields({
  thesisId,
  milestones,
}: Pick<UploadFormProps, "thesisId" | "milestones">) {
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor={`title-${thesisId}`}>
          Draft title
        </label>
        <input
          className="input"
          id={`title-${thesisId}`}
          name="title"
          maxLength={120}
          required
        />
      </div>
      {milestones.length > 0 && (
        <div className="field">
          <label className="field__label" htmlFor={`milestone-${thesisId}`}>
            Milestone
          </label>
          <select
            className="select"
            id={`milestone-${thesisId}`}
            name="milestoneId"
            defaultValue=""
          >
            <option value="">No milestone</option>
            {milestones.map((milestone) => (
              <option key={milestone.id} value={milestone.id}>
                {milestone.title}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}

function FileField({
  thesisId,
  submissionId,
  limitMb,
}: Pick<UploadFormProps, "thesisId" | "submissionId"> & { limitMb: number }) {
  return (
    <div className="field">
      <label
        className="field__label"
        htmlFor={`file-${submissionId ?? thesisId}`}
      >
        {submissionId ? "New version" : "File"}
      </label>
      <input
        className="input"
        id={`file-${submissionId ?? thesisId}`}
        name="file"
        type="file"
        accept=".pdf,.zip,application/pdf,application/zip"
        required
      />
      <span className="chat__composer-note">
        PDF or ZIP, up to {limitMb} MB.
      </span>
    </div>
  );
}

export function UploadForm({
  thesisId,
  submissionId,
  milestones,
  maxBytes,
  onSuccess,
}: UploadFormProps) {
  const { error, busy, limitMb, handleSubmit } = useUploadForm({
    maxBytes,
    onSuccess,
  });

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="thesisId" value={thesisId} />
      {submissionId ? (
        <input type="hidden" name="submissionId" value={submissionId} />
      ) : (
        <DraftDetailFields thesisId={thesisId} milestones={milestones} />
      )}
      <FileField
        thesisId={thesisId}
        submissionId={submissionId}
        limitMb={limitMb}
      />
      {error && (
        <p className="feedback feedback--error" role="alert">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Uploading..." : "Upload"}
        </Button>
      </div>
    </form>
  );
}
