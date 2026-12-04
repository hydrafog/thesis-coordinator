import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { getMaxUploadBytes } from "@/core/config/app-config";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Panel } from "@/core/ui/panel";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import { ChapterAnnotator } from "@/features/review/presentation/chapter-annotator";
import { SimilarityReport } from "@/features/review/presentation/similarity-report";
import { SupervisorReportForm } from "@/features/review/presentation/supervisor-report-form";
import {
  loadReviewWorkspace,
  type ReviewActionBadge,
} from "@/features/review/service/review-service";
import { LockControl } from "@/features/submissions/presentation/lock-control";
import { VersionList } from "@/features/submissions/presentation/version-list";
import { formatDateTime } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{ thesisId?: string }>;
}

const ACTION_BADGE_STATUS: Record<ReviewActionBadge, StatusKey> = {
  "Report Done": "complete",
  "Ready to Lock": "approved",
  "Similarity Pending": "needs-work",
  "Needs Review": "submitted",
};

export default async function ReviewPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (!user || !user.roles.includes(UserRole.COORDINATOR)) {
    redirect("/sign-in");
  }
  const params = searchParams ? await searchParams : {};
  const workspace = await loadReviewWorkspace(user, params.thesisId ?? null);
  const selected = workspace.selected;
  const activeThesis = selected
    ? (workspace.theses.find((thesis) => thesis.id === selected.thesisId) ??
      null)
    : null;

  const approvedCount = selected
    ? selected.submissions.filter((s) => s.reviewState === "approved").length
    : 0;
  const needsRevisionCount = selected
    ? selected.submissions.filter((s) => s.reviewState === "changes-requested")
        .length
    : 0;

  const primarySubmission = selected
    ? (selected.submissions.find((s) => s.state === "LOCKED") ??
      selected.submissions[0] ??
      null)
    : null;

  const isLatestApproved =
    primarySubmission !== null && primarySubmission.reviewState === "approved";
  const isSimilarityAccepted =
    primarySubmission !== null &&
    primarySubmission.latestVersion !== null &&
    primarySubmission.similarity !== null &&
    primarySubmission.similarity.state === "COMPLETED" &&
    primarySubmission.similarity.inputVersion ===
      primarySubmission.latestVersion &&
    primarySubmission.similarity.resolution === "ACCEPTED";
  const isFinalLocked = selected
    ? selected.submissions.some((s) => s.state === "LOCKED")
    : false;

  const readinessSteps = [
    {
      key: "approve",
      title: "1. Approve latest version",
      description:
        "Review the student's draft and submit an approving decision.",
      done: isLatestApproved,
      href: "#review-decision",
      cta: "Review draft",
    },
    {
      key: "similarity",
      title: "2. Accept similarity check",
      description:
        "Run the plagiarism similarity check on the PDF draft and accept the result.",
      done: isSimilarityAccepted,
      href: "#similarity-section",
      cta: "Check similarity",
    },
    {
      key: "lock",
      title: "3. Lock final submission",
      description:
        "Lock the approved draft as the final thesis version for defense.",
      done: isFinalLocked,
      href: "#lock-section",
      cta: "Lock submission",
    },
  ];

  const remainingSteps = readinessSteps.filter((step) => !step.done).length;

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        {!selected ? (
          <section className="card">
            <EmptyState
              title="No supervised students"
              text="Approve a proposal to start supervising a student and reviewing drafts."
              action={
                <Link className="btn btn--primary" href="/students">
                  Open students
                </Link>
              }
            />
          </section>
        ) : (
          <>
            <section className="card">
              <div className="section__head">
                <div>
                  <h2 className="section__label">
                    {activeThesis?.studentName ?? "Supervised thesis"}
                  </h2>
                  {activeThesis && (
                    <p className="muted">{activeThesis.title}</p>
                  )}
                </div>
                <span className="section__count">
                  {selected.submissions.length}{" "}
                  {selected.submissions.length === 1 ? "draft" : "drafts"}
                </span>
              </div>

              <VersionList
                submissions={selected.submissions}
                renderActions={(submission) => {
                  const isPrimary = primarySubmission?.id === submission.id;
                  return (
                    <div className="stack">
                      {submission.state !== "LOCKED" &&
                        submission.latestVersion !== null && (
                          <div id={isPrimary ? "review-decision" : undefined}>
                            <ChapterAnnotator
                              submissionId={submission.id}
                              version={submission.latestVersion}
                            />
                          </div>
                        )}
                      {submission.latestVersion !== null && (
                        <div id={isPrimary ? "similarity-section" : undefined}>
                          <SimilarityReport
                            submissionId={submission.id}
                            latestVersion={submission.latestVersion}
                            isPdf={
                              submission.versions[0]?.mimeType ===
                              "application/pdf"
                            }
                            report={submission.similarity}
                          />
                        </div>
                      )}
                      {submission.state !== "LOCKED" && (
                        <div id={isPrimary ? "lock-section" : undefined}>
                          {submission.reviewState === "approved" ? (
                            <LockControl submissionId={submission.id} />
                          ) : (
                            <p className="muted">
                              Approve the latest version before locking it as
                              the final submission.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }}
              />
            </section>

            <section className="card">
              <div className="section__head">
                <h2 className="section__label">Coordinator report</h2>
                <StatusBadge
                  status={
                    selected.report
                      ? "complete"
                      : selected.blockers.length === 0
                        ? "approved"
                        : "pending"
                  }
                  label={
                    selected.report
                      ? "Submitted"
                      : selected.blockers.length === 0
                        ? "Ready to upload"
                        : `${remainingSteps} step${remainingSteps === 1 ? "" : "s"} remaining`
                  }
                />
              </div>

              {selected.report && (
                <div className="record">
                  <div className="record__main">
                    <span className="person__name">
                      {selected.report.fileName}
                    </span>
                    <span className="person__sub">
                      Submitted {formatDateTime(selected.report.submittedAt)}
                    </span>
                  </div>
                  <div className="record__end">
                    <a
                      className="btn btn--sm btn--outline"
                      href={selected.report.downloadUrl}
                    >
                      Download PDF
                    </a>
                  </div>
                </div>
              )}

              <ol className="records" aria-label="Coordinator report readiness">
                {readinessSteps.map((step) => (
                  <li key={step.key} className="record">
                    <div className="record__main">
                      <span className="person__name">{step.title}</span>
                      <span className="person__sub">{step.description}</span>
                    </div>
                    <div className="record__end">
                      {step.done ? (
                        <StatusBadge status="complete" label="Done" />
                      ) : (
                        <>
                          <StatusBadge status="pending" label="Required" />
                          {primarySubmission && (
                            <a
                              className="btn btn--sm btn--outline"
                              href={step.href}
                            >
                              {step.cta}
                            </a>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ol>

              {selected.blockers.length === 0 && (
                <SupervisorReportForm
                  thesisId={selected.thesisId}
                  maxBytes={getMaxUploadBytes()}
                />
              )}
            </section>
          </>
        )}
      </main>

      <aside className="workspace__rail">
        {selected && (
          <Panel id="review-summary" title="Summary">
            <div className="kv">
              <div className="kv__row">
                <span className="kv__key">Drafts uploaded</span>
                <span className="kv__value num">
                  {selected.submissions.length}
                </span>
              </div>
              <div className="kv__row">
                <span className="kv__key">Approved drafts</span>
                <span className="kv__value num">{approvedCount}</span>
              </div>
              <div className="kv__row">
                <span className="kv__key">Needs revision</span>
                <span className="kv__value num">{needsRevisionCount}</span>
              </div>
              <div className="kv__row">
                <span className="kv__key">Coordinator report</span>
                <span className="kv__value">
                  <StatusBadge
                    status={selected.report ? "complete" : "pending"}
                    label={selected.report ? "Submitted" : "Pending"}
                  />
                </span>
              </div>
            </div>
          </Panel>
        )}

        <Panel id="review-students" title="Supervised theses">
          {workspace.theses.length === 0 ? (
            <p className="muted-block">
              Approve a proposal to start supervising a student.
            </p>
          ) : (
            <div className="records">
              {workspace.theses.map((thesis) => {
                const isCurrent = selected?.thesisId === thesis.id;
                return (
                  <div key={thesis.id} className="record">
                    <Link
                      className="record__main"
                      href={`/review?thesisId=${thesis.id}`}
                      aria-current={isCurrent ? "page" : undefined}
                      style={{ textDecoration: "none" }}
                    >
                      <span className="person__name">{thesis.studentName}</span>
                      <span className="person__sub">{thesis.title}</span>
                    </Link>
                    <div className="record__end">
                      <StatusBadge
                        status={ACTION_BADGE_STATUS[thesis.actionBadge]}
                        label={thesis.actionBadge}
                      />
                      <Link
                        className="btn btn--ghost btn--icon btn--sm"
                        href="/coordinator/messages"
                        title={`Message ${thesis.studentName}`}
                      >
                        <Icon name="chat-1-line" small />
                        <span className="sr-only">
                          Message {thesis.studentName}
                        </span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </aside>
    </div>
  );
}
