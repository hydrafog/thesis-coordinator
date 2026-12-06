import React from "react";
import { EmptyState } from "@/core/ui/empty-state";
import { FileIcon, Icon } from "@/core/ui/icon";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import { formatDateTime } from "@/lib/utils/date";
import { formatFileSize } from "@/lib/utils/format";
import type {
  ReviewView,
  SubmissionView,
  VersionView,
} from "../service/submission-view";
import { EarlierVersionsToggle } from "./supervision-upload-controls";

const DECISION_STATUS: Record<string, StatusKey> = {
  APPROVED: "approved",
  CHANGES_REQUESTED: "changes-requested",
  REJECTED: "rejected",
};

export interface VersionListProps {
  submissions: SubmissionView[];
  renderActions?: (submission: SubmissionView) => React.ReactNode;
}

function shortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function VersionRow({ version }: { version: VersionView }) {
  return (
    <div className="resource-row">
      <div className="resource-row__top">
        <div className="resource-row__info">
          <FileIcon fileName={version.fileName} small />
          <span className="resource-row__name" title={version.fileName}>
            {version.fileName}
          </span>
        </div>
        <div className="resource-row__meta">
          <div className="meta-pills">
            <span className="meta-pill">v{version.version}</span>
            <span className="meta-pill">
              {formatFileSize(version.fileSize)}
            </span>
            <span className="meta-pill">{shortDate(version.createdAt)}</span>
          </div>
          <a className="btn btn--sm" href={version.downloadUrl}>
            <Icon name="download-2-line" small />
            <span>Download</span>
          </a>
        </div>
      </div>
    </div>
  );
}

function ReviewEntry({ review }: { review: ReviewView }) {
  return (
    <div className="kv">
      <div className="split">
        <span className="kv__key">
          Advisor feedback on v{review.version},{" "}
          {formatDateTime(review.createdAt)}
        </span>
        <StatusBadge status={DECISION_STATUS[review.decision] ?? "pending"} />
      </div>
      {review.comments ? (
        <p className="review__comment">{review.comments}</p>
      ) : null}
      {review.annotations.length > 0 ? (
        <div className="kv">
          {review.annotations.map((annotation) => (
            <div key={annotation.id} className="kv__row">
              <span className="kv__key">
                {annotation.chapter}
                {annotation.page ? `, page ${annotation.page}` : ""}
              </span>
              <span className="review__comment">
                {annotation.quote ? `"${annotation.quote}" ` : ""}
                {annotation.comment}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

interface SubmissionHistory {
  latestFile: VersionView | null;
  earlierFiles: VersionView[];
  latestReviews: ReviewView[];
  earlierReviews: ReviewView[];
  earlierCount: number;
}

function splitSubmissionHistory(submission: SubmissionView): SubmissionHistory {
  const sortedVersions = [...submission.versions].sort(
    (a, b) => b.version - a.version,
  );
  const latestFile = sortedVersions[0] ?? null;
  const earlierFiles = sortedVersions.slice(1);
  const latestReviews = latestFile
    ? submission.reviews.filter((r) => r.version === latestFile.version)
    : submission.reviews;
  const earlierReviews = latestFile
    ? submission.reviews.filter((r) => r.version !== latestFile.version)
    : [];
  const earlierCount =
    earlierFiles.length > 0 ? earlierFiles.length : earlierReviews.length;
  return {
    latestFile,
    earlierFiles,
    latestReviews,
    earlierReviews,
    earlierCount,
  };
}

function SubmissionHead({ submission }: { submission: SubmissionView }) {
  return (
    <div className="review__head">
      <div className="person__copy">
        <span className="person__name">{submission.title}</span>
        <span className="person__sub">
          {submission.milestoneTitle ?? "General draft"}
        </span>
      </div>
      <div className="record__end">
        {submission.state === "LOCKED" ? <StatusBadge status="locked" /> : null}
        {submission.state === "SUPERSEDED" ? (
          <StatusBadge status="superseded" />
        ) : null}
        <StatusBadge status={submission.reviewState} />
      </div>
    </div>
  );
}

function EarlierHistory({
  earlierFiles,
  earlierReviews,
}: {
  earlierFiles: VersionView[];
  earlierReviews: ReviewView[];
}) {
  return (
    <>
      {earlierFiles.length > 0 ? (
        <div className="resource-list">
          {earlierFiles.map((version) => (
            <VersionRow key={version.id} version={version} />
          ))}
        </div>
      ) : null}
      {earlierReviews.length > 0 ? (
        <div className="records">
          {earlierReviews.map((review) => (
            <ReviewEntry key={review.id} review={review} />
          ))}
        </div>
      ) : null}
    </>
  );
}

function SubmissionCard({
  submission,
  renderActions,
}: {
  submission: SubmissionView;
  renderActions?: (submission: SubmissionView) => React.ReactNode;
}) {
  const {
    latestFile,
    earlierFiles,
    latestReviews,
    earlierReviews,
    earlierCount,
  } = splitSubmissionHistory(submission);

  return (
    <article className="review">
      <SubmissionHead submission={submission} />

      {latestFile ? (
        <div className="resource-list">
          <VersionRow version={latestFile} />
        </div>
      ) : null}

      {latestReviews.length > 0 ? (
        <div className="records">
          {latestReviews.map((review) => (
            <ReviewEntry key={review.id} review={review} />
          ))}
        </div>
      ) : null}

      {earlierCount > 0 ? (
        <EarlierVersionsToggle count={earlierCount}>
          <EarlierHistory
            earlierFiles={earlierFiles}
            earlierReviews={earlierReviews}
          />
        </EarlierVersionsToggle>
      ) : null}

      {renderActions?.(submission)}
    </article>
  );
}

export function VersionList({ submissions, renderActions }: VersionListProps) {
  if (submissions.length === 0) {
    return (
      <EmptyState
        title="No drafts uploaded yet"
        text="Uploaded drafts and advisor feedback appear here (PDF or ZIP up to 50 MB)."
      />
    );
  }

  return (
    <div className="records">
      {submissions.map((submission) => (
        <SubmissionCard
          key={submission.id}
          submission={submission}
          renderActions={renderActions}
        />
      ))}
    </div>
  );
}
