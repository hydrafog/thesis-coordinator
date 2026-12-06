"use client";

import { Button } from "@/core/ui/button";
import { useSupervisorReportForm } from "./supervisor-report-form/use-supervisor-report-form";

export interface SupervisorReportFormProps {
  thesisId: string;
  maxBytes: number;
}

function ReportFields({ thesisId }: { thesisId: string }) {
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor={`report-file-${thesisId}`}>
          Coordinator report (PDF)
        </label>
        <input
          className="input"
          id={`report-file-${thesisId}`}
          name="file"
          type="file"
          accept=".pdf,application/pdf"
          required
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`report-summary-${thesisId}`}>
          Summary
        </label>
        <textarea
          className="textarea"
          id={`report-summary-${thesisId}`}
          name="summary"
          maxLength={1000}
        />
      </div>
    </>
  );
}

export function SupervisorReportForm({
  thesisId,
  maxBytes,
}: SupervisorReportFormProps) {
  const { error, busy, handleSubmit } = useSupervisorReportForm(maxBytes);

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="thesisId" value={thesisId} />
      <ReportFields thesisId={thesisId} />
      {error && (
        <p className="feedback feedback--error" role="alert">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Uploading..." : "Submit report"}
        </Button>
      </div>
    </form>
  );
}
