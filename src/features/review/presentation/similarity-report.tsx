"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { StatusBadge } from "@/core/ui/status-badge";
import { useToast } from "@/core/ui/toast";
import type { SimilarityView } from "@/features/submissions/service/submission-view";
import { resolveSimilarityAction, runSimilarityAction } from "../actions";

export interface SimilarityReportProps {
  submissionId: string;
  latestVersion: number;
  isPdf: boolean;
  report: SimilarityView | null;
}

export function SimilarityReport({
  submissionId,
  latestVersion,
  isPdf,
  report,
}: SimilarityReportProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [resolution, setResolution] = useState<"ACCEPTED" | "REJECTED">(
    "ACCEPTED",
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isPdf) {
    return (
      <p className="feedback feedback--info">
        Similarity checks apply to PDF drafts only.
      </p>
    );
  }

  async function perform(
    work: () => Promise<{ success: boolean; error?: string }>,
    successMessage: string,
  ) {
    setBusy(true);
    setError(null);
    const result = await work();
    setBusy(false);
    if (!result.success) {
      const msg = result.error ?? "The request failed.";
      setError(msg);
      showToast({ tone: "error", message: msg });
      return;
    }
    showToast({ tone: "success", message: successMessage });
    router.refresh();
  }

  const stale = report !== null && report.inputVersion !== latestVersion;
  const canResolve =
    report?.state === "COMPLETED" && !stale && report.resolution === null;

  return (
    <div className="kv">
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

      {report?.state === "COMPLETED" && (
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
      )}

      {report?.resolution && (
        <div className="kv__row">
          <span className="kv__key">Decision</span>
          <span className="kv__value">
            <StatusBadge
              status={
                report.resolution === "ACCEPTED" ? "approved" : "rejected"
              }
            />
            {report.resolutionNotes ? ` ${report.resolutionNotes}` : ""}
          </span>
        </div>
      )}

      {canResolve && (
        <div className="form-grid">
          <div className="field">
            <label
              className="field__label"
              htmlFor={`resolution-${submissionId}`}
            >
              Your decision
            </label>
            <select
              className="select"
              id={`resolution-${submissionId}`}
              value={resolution}
              onChange={(event) =>
                setResolution(event.target.value as "ACCEPTED" | "REJECTED")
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
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>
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
      )}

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
          {report ? "Run again" : "Run similarity check"}
        </Button>
      </div>
    </div>
  );
}
