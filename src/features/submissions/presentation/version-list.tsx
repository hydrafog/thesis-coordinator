import React from "react";
import { EmptyState } from "@/core/ui/empty-state";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import { formatDateTime } from "@/lib/utils/date";
import { formatFileSize } from "@/lib/utils/format";
import type { SubmissionView } from "../service/submission-view";

const DECISION_STATUS: Record<string, StatusKey> = {
  APPROVED: "approved",
  CHANGES_REQUESTED: "changes-requested",
  REJECTED: "rejected",
};

export interface VersionListProps {
  submissions: SubmissionView[];
  renderActions?: (submission: SubmissionView) => React.ReactNode;
}

export function VersionList({ submissions, renderActions }: VersionListProps) {
  if (submissions.length === 0) {
    return (
      <EmptyState
        title="No drafts yet"
        text="Uploaded drafts and their versions appear here."
      />
    );
  }

  return (
    <div className="records">
      {submissions.map((submission) => (
        <article key={submission.id} className="review">
          <div className="review__head">
            <div className="person__copy">
              <span className="person__name">{submission.title}</span>
              <span className="person__sub">
                {submission.milestoneTitle ?? "General draft"}
              </span>
            </div>
            <div className="record__end">
              {submission.state === "LOCKED" && (
                <StatusBadge
                  status="locked"
                  tone="info"
                  label="Final, locked"
                />
              )}
              {submission.state === "SUPERSEDED" && (
                <StatusBadge
                  status="superseded"
                  tone="warning"
                  label="Superseded"
                />
              )}
              <StatusBadge status={submission.reviewState} />
            </div>
          </div>

          <div className="file-list">
            {submission.versions.map((version) => (
              <div key={version.id} className="file-list__row">
                <div className="record__main">
                  <div className="cluster">
                    <StatusBadge status="draft" label={`v${version.version}`} />
                    <span className="person__name">{version.fileName}</span>
                  </div>
                  <span className="person__sub">
                    {formatFileSize(version.fileSize)}, uploaded{" "}
                    {formatDateTime(version.createdAt)}
                  </span>
                </div>
                <div className="record__end">
                  <a
                    className="btn btn--sm btn--outline"
                    href={version.downloadUrl}
                  >
                    Download
                  </a>
                </div>
              </div>
            ))}
          </div>

          {submission.reviews.length > 0 && (
            <div className="records">
              {submission.reviews.map((review) => (
                <div key={review.id} className="kv">
                  <div className="split">
                    <span className="kv__key">
                      Feedback on v{review.version},{" "}
                      {formatDateTime(review.createdAt)}
                    </span>
                    <StatusBadge
                      status={DECISION_STATUS[review.decision] ?? "pending"}
                    />
                  </div>
                  {review.comments && (
                    <p className="review__comment">{review.comments}</p>
                  )}
                  {review.annotations.length > 0 && (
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
                  )}
                </div>
              ))}
            </div>
          )}

          {renderActions?.(submission)}
        </article>
      ))}
    </div>
  );
}
