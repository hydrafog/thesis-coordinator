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

type FeedbackThesis = ReviewWorkspace["theses"][number];
type SelectedWorkspace = NonNullable<ReviewWorkspace["selected"]>;
type FeedbackSubmission = SelectedWorkspace["submissions"][number];

function FeedbackHead({
  activeThesis,
  draftCount,
}: {
  activeThesis: FeedbackThesis | null;
  draftCount: number;
}) {
  return (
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
        {draftCount} {draftCount === 1 ? "draft" : "drafts"}
      </span>
    </div>
  );
}

function ThesisTabs({
  theses,
  selectedThesisId,
}: {
  theses: FeedbackThesis[];
  selectedThesisId: string;
}) {
  return (
    <nav className="tabs" aria-label="Select supervised student">
      {theses.map((thesis) => (
        <Link
          key={thesis.id}
          className="tab"
          href={`/students?tab=feedback&thesisId=${encodeURIComponent(thesis.id)}`}
          aria-pressed={thesis.id === selectedThesisId}
        >
          {thesis.studentName}
        </Link>
      ))}
    </nav>
  );
}

function SubmissionActions({ submission }: { submission: FeedbackSubmission }) {
  const latestFile = submission.versions[0] ?? null;
  const isPdf =
    latestFile?.mimeType === "application/pdf" ||
    latestFile?.fileName.toLowerCase().endsWith(".pdf") ||
    false;
  return (
    <div className="stack">
      {submission.state !== "LOCKED" && submission.latestVersion !== null ? (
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
}

function DraftsCard({
  theses,
  selected,
  activeThesis,
}: {
  theses: FeedbackThesis[];
  selected: SelectedWorkspace;
  activeThesis: FeedbackThesis | null;
}) {
  return (
    <section className="card">
      <FeedbackHead
        activeThesis={activeThesis}
        draftCount={selected.submissions.length}
      />

      {theses.length > 1 ? (
        <ThesisTabs theses={theses} selectedThesisId={selected.thesisId} />
      ) : null}

      <VersionList
        submissions={selected.submissions}
        renderActions={(submission) => (
          <SubmissionActions submission={submission} />
        )}
      />
    </section>
  );
}

function ReportFile({
  report,
}: {
  report: NonNullable<SelectedWorkspace["report"]>;
}) {
  return (
    <div className="resource-row">
      <div className="resource-row__top">
        <div className="resource-row__info">
          <Icon name="pdf-fill" small className="icon--pdf" />
          <span className="resource-row__name">{report.fileName}</span>
        </div>
        <div className="resource-row__meta">
          <span className="muted">
            Submitted {formatDateTime(report.submittedAt)}
          </span>
          <a className="btn btn--sm" href={report.downloadUrl}>
            <Icon name="download-2-line" small />
            <span>Download</span>
          </a>
        </div>
      </div>
    </div>
  );
}

function ReportBlockers({ blockers }: { blockers: string[] }) {
  return (
    <div className="section">
      <p className="muted-block">
        Complete these steps before uploading the advisor report:
      </p>
      <ul className="records">
        {blockers.map((blocker) => (
          <li key={blocker} className="record">
            <span className="person__name">{blocker}</span>
            <StatusBadge status="pending" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function AdvisorReportCard({
  selected,
  activeThesis,
  maxUploadBytes,
}: {
  selected: SelectedWorkspace;
  activeThesis: FeedbackThesis | null;
  maxUploadBytes: number;
}) {
  return (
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

      {selected.report ? <ReportFile report={selected.report} /> : null}

      {selected.blockers.length > 0 ? (
        <ReportBlockers blockers={selected.blockers} />
      ) : (
        <SupervisorReportForm
          thesisId={selected.thesisId}
          maxBytes={maxUploadBytes}
        />
      )}
    </section>
  );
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
      <DraftsCard
        theses={theses}
        selected={selected}
        activeThesis={activeThesis}
      />

      <AdvisorReportCard
        selected={selected}
        activeThesis={activeThesis}
        maxUploadBytes={maxUploadBytes}
      />
    </div>
  );
}
