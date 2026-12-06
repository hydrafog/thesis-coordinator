"use client";

import type { SimilarityView } from "@/features/submissions/service/submission-view";
import {
  ResolutionForm,
  SimilarityFooter,
  SimilaritySummary,
} from "./similarity-report/parts";
import { useSimilarityReport } from "./similarity-report/use-similarity-report";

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
  const { resolution, setResolution, notes, setNotes, error, busy, perform } =
    useSimilarityReport();

  if (!isPdf) {
    return (
      <p className="feedback feedback--info">
        Similarity checks apply to PDF drafts only.
      </p>
    );
  }

  const stale = report !== null && report.inputVersion !== latestVersion;
  const canResolve =
    report?.state === "COMPLETED" && !stale && report.resolution === null;

  return (
    <div className="kv">
      <SimilaritySummary report={report} stale={stale} />

      {canResolve && (
        <ResolutionForm
          submissionId={submissionId}
          resolution={resolution}
          notes={notes}
          busy={busy}
          perform={perform}
          onResolutionChange={setResolution}
          onNotesChange={setNotes}
        />
      )}

      <SimilarityFooter
        submissionId={submissionId}
        hasReport={Boolean(report)}
        error={error}
        busy={busy}
        perform={perform}
      />
    </div>
  );
}
