"use client";

import { Button } from "@/core/ui/button";
import { StatusBadge } from "@/core/ui/status-badge";
import type { SimilarityView } from "@/features/submissions/service/submission-view";
import { resolveSimilarityAction, runSimilarityAction } from "../../actions";
import type { SimilarityPerform } from "./use-similarity-report";

function SimilarityStatusRow({ report }: { report: SimilarityView | null }) {
  return (
    <div className="kv__row">
      <span className="kv__key">Similarity check</span>
      <span className="kv__value">
        {!report && "Not run yet"}
        {report?.state === "PENDING" && <StatusBadge status="pending" />}
        {report?.state === "COMPLETED" && <StatusBadge status="complete" />}
        {report?.state === "FAILED" && (
          <StatusBadge status="failed" tone="danger" label="Failed" />
        )}
      </span>
    </div>
  );
}

function SimilarityResultRows({
  report,
  stale,
}: {
  report: SimilarityView;
  stale: boolean;
}) {
  return (
    <>
      <div className="kv__row">
        <span className="kv__key">Matching text</span>
        <span className="kv__value num">{report.score.toFixed(1)}%</span>
      </div>
      <div className="kv__row">
        <span className="kv__key">Checked version</span>
        <span className="kv__value">
          v{report.inputVersion} ({report.provider})
          {stale ? ", a newer version exists" : ""}
        </span>
      </div>
      {report.topMatches.length > 0 && (
        <div className="kv__row">
          <span className="kv__key">Closest stored theses</span>
          <span className="kv__value">
            {report.topMatches
              .map((ratio) => `${ratio.toFixed(1)}%`)
              .join(", ")}
          </span>
        </div>
      )}
    </>
  );
}

function SimilarityDecisionRow({ report }: { report: SimilarityView }) {
  return (
    <div className="kv__row">
      <span className="kv__key">Decision</span>
      <span className="kv__value">
        <StatusBadge
          status={report.resolution === "ACCEPTED" ? "approved" : "rejected"}
        />
        {report.resolutionNotes ? ` ${report.resolutionNotes}` : ""}
      </span>
    </div>
  );
}

interface ResolutionFieldsProps {
  submissionId: string;
  resolution: "ACCEPTED" | "REJECTED";
  notes: string;
  onResolutionChange: (value: "ACCEPTED" | "REJECTED") => void;
  onNotesChange: (value: string) => void;
}

function ResolutionFields({
  submissionId,
  resolution,
  notes,
  onResolutionChange,
  onNotesChange,
}: ResolutionFieldsProps) {
  return (
    <>
      <div className="field">
        <label className="field__label" htmlFor={`resolution-${submissionId}`}>
          Your decision
        </label>
        <select
          className="select"
          id={`resolution-${submissionId}`}
          value={resolution}
          onChange={(event) =>
            onResolutionChange(event.target.value as "ACCEPTED" | "REJECTED")
          }
        >
          <option value="ACCEPTED">Accept the result</option>
          <option value="REJECTED">Not acceptable</option>
        </select>
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`notes-${submissionId}`}>
          Notes
        </label>
        <textarea
          className="textarea"
          id={`notes-${submissionId}`}
          maxLength={800}
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
        />
      </div>
    </>
  );
}

interface ResolutionFormProps extends ResolutionFieldsProps {
  busy: boolean;
  perform: SimilarityPerform;
}

export function ResolutionForm({
  submissionId,
  resolution,
  notes,
  busy,
  perform,
  onResolutionChange,
  onNotesChange,
}: ResolutionFormProps) {
  return (
    <div className="form-grid">
      <ResolutionFields
        submissionId={submissionId}
        resolution={resolution}
        notes={notes}
        onResolutionChange={onResolutionChange}
        onNotesChange={onNotesChange}
      />
      <div>
        <Button
          variant="primary"
          disabled={busy}
          onClick={() =>
            perform(
              () =>
                resolveSimilarityAction(submissionId, {
                  resolution,
                  notes: notes.trim() === "" ? null : notes,
                }),
              resolution === "ACCEPTED"
                ? "Similarity result accepted."
                : "Similarity decision saved.",
            )
          }
        >
          Save decision
        </Button>
      </div>
    </div>
  );
}

export function SimilaritySummary({
  report,
  stale,
}: {
  report: SimilarityView | null;
  stale: boolean;
}) {
  return (
    <>
      <SimilarityStatusRow report={report} />

      {report?.state === "COMPLETED" && (
        <SimilarityResultRows report={report} stale={stale} />
      )}

      {report?.resolution && <SimilarityDecisionRow report={report} />}
    </>
  );
}

export function SimilarityFooter({
  submissionId,
  hasReport,
  error,
  busy,
  perform,
}: {
  submissionId: string;
  hasReport: boolean;
  error: string | null;
  busy: boolean;
  perform: SimilarityPerform;
}) {
  return (
    <>
      {error && (
        <p className="feedback feedback--error" role="alert">
          {error}
        </p>
      )}
      <div>
        <Button
          size="sm"
          disabled={busy}
          onClick={() =>
            perform(
              () => runSimilarityAction(submissionId),
              "Similarity check completed.",
            )
          }
        >
          {hasReport ? "Run again" : "Run similarity check"}
        </Button>
      </div>
    </>
  );
}
