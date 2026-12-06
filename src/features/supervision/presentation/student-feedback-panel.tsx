import React from "react";
import Link from "next/link";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import { ChapterAnnotator } from "@/features/review/presentation/chapter-annotator";
import { SimilarityReport } from "@/features/review/presentation/similarity-report";
import { SupervisorReportForm } from "@/features/review/presentation/supervisor-report-form";
import type {
  ReviewActionBadge,
  ReviewWorkspace,
} from "@/features/review/service/review-service";
import { LockControl } from "@/features/submissions/presentation/lock-control";
import { VersionList } from "@/features/submissions/presentation/version-list";
import { formatDateTime } from "@/lib/utils/date";

const ACTION_BADGE_STATUS: Record<ReviewActionBadge, StatusKey> = {
  "Report Done": "complete",
  "Ready to Lock": "approved",
  "Similarity Pending": "needs-work",
  "Needs Review": "submitted",
};

export interface StudentFeedbackPanelProps {
  reviewWorkspace: ReviewWorkspace;
  maxUploadBytes: number;
}

export function StudentFeedbackPanel({
  reviewWorkspace,
  maxUploadBytes,
}: StudentFeedbackPanelProps) {
  const { theses, selected } = reviewWorkspace;
  const activeThesis = selected
    ? (theses.find((t) => t.id === selected.thesisId) ?? null)
    : null;

  if (!selected) {
    return (
      <section className="card">
        <EmptyState
          title="No chapter feedback yet"
          text="Approve a student proposal to review chapter drafts, run similarity checks, and upload advisor reports."
        />
      </section>
    );
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="section__head">
          <div>
            <h2 className="section__label">
              Chapter feedback
              {activeThesis ? `, ${activeThesis.studentName}` : ""}
            </h2>
            {activeThesis ? (
              <p className="muted-block">{activeThesis.title}</p>
            ) : null}
          </div>
          <span className="section__count">
            {selected.submissions.length}{" "}
            {selected.submissions.length === 1 ? "draft" : "drafts"}
          </span>
        </div>

        {theses.length > 1 ? (
          <nav className="tabs" aria-label="Select supervised student">
            {theses.map((thesis) => (
              <Link
                key={thesis.id}
                className="tab"
                href={`/students?tab=feedback&thesisId=${encodeURIComponent(thesis.id)}`}
                aria-pressed={thesis.id === selected.thesisId}
              >
                {thesis.studentName}
              </Link>
            ))}
          </nav>
        ) : null}

        <VersionList
          submissions={selected.submissions}
          renderActions={(submission) => {
            const latestFile = submission.versions[0] ?? null;
            const isPdf =
              latestFile?.mimeType === "application/pdf" ||
              latestFile?.fileName.toLowerCase().endsWith(".pdf") ||
              false;
            return (
              <div className="stack">
                {submission.state !== "LOCKED" &&
                submission.latestVersion !== null ? (
                  <ChapterAnnotator
                    submissionId={submission.id}
                    version={submission.latestVersion}
                  />
                ) : null}
                {submission.latestVersion !== null ? (
                  <SimilarityReport
                    submissionId={submission.id}
                    latestVersion={submission.latestVersion}
                    isPdf={isPdf}
                    report={submission.similarity}
                  />
                ) : null}
                {submission.state !== "LOCKED" &&
                submission.reviewState === "approved" ? (
                  <LockControl submissionId={submission.id} />
                ) : null}
              </div>
            );
          }}
        />
      </section>

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Advisor report</h2>
          {activeThesis ? (
            <StatusBadge
              status={ACTION_BADGE_STATUS[activeThesis.actionBadge]}
              label={activeThesis.actionBadge}
            />
          ) : null}
        </div>

        {selected.report ? (
          <div className="resource-row">
            <div className="resource-row__top">
              <div className="resource-row__info">
                <Icon name="pdf-fill" small className="icon--pdf" />
                <span className="resource-row__name">
                  {selected.report.fileName}
                </span>
              </div>
              <div className="resource-row__meta">
                <span className="muted">
                  Submitted {formatDateTime(selected.report.submittedAt)}
                </span>
                <a className="btn btn--sm" href={selected.report.downloadUrl}>
                  <Icon name="download-2-line" small />
                  <span>Download</span>
                </a>
              </div>
            </div>
          </div>
        ) : null}

        {selected.blockers.length > 0 ? (
          <div className="section">
            <p className="muted-block">
              Complete these steps before uploading the advisor report:
            </p>
            <ul className="records">
              {selected.blockers.map((blocker) => (
                <li key={blocker} className="record">
                  <span className="person__name">{blocker}</span>
                  <StatusBadge status="pending" />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <SupervisorReportForm
            thesisId={selected.thesisId}
            maxBytes={maxUploadBytes}
          />
        )}
      </section>
    </div>
  );
}
