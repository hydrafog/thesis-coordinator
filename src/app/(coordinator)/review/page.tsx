import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { getMaxUploadBytes } from "@/core/config/app-config";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Panel } from "@/core/ui/panel";
import { StatusBadge } from "@/core/ui/status-badge";
import { ChapterAnnotator } from "@/features/review/presentation/chapter-annotator";
import { SimilarityReport } from "@/features/review/presentation/similarity-report";
import { SupervisorReportForm } from "@/features/review/presentation/supervisor-report-form";
import { loadReviewWorkspace } from "@/features/review/service/review-service";
import { LockControl } from "@/features/submissions/presentation/lock-control";
import { VersionList } from "@/features/submissions/presentation/version-list";
import { formatDateTime } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{ thesisId?: string }>;
}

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
                renderActions={(submission) => (
                  <div className="stack">
                    {submission.state !== "LOCKED" &&
                      submission.latestVersion !== null && (
                        <details className="disclosure">
                          <summary className="disclosure__summary">
                            Review version {submission.latestVersion}
                          </summary>
                          <div className="disclosure__body">
                            <ChapterAnnotator
                              submissionId={submission.id}
                              version={submission.latestVersion}
                            />
                          </div>
                        </details>
                      )}
                    {submission.latestVersion !== null && (
                      <SimilarityReport
                        submissionId={submission.id}
                        latestVersion={submission.latestVersion}
                        isPdf={
                          submission.versions[0]?.mimeType === "application/pdf"
                        }
                        report={submission.similarity}
                      />
                    )}
                    {submission.state !== "LOCKED" &&
                      submission.reviewState === "approved" && (
                        <LockControl submissionId={submission.id} />
                      )}
                  </div>
                )}
              />
            </section>

            <section className="card">
              <div className="section__head">
                <h2 className="section__label">Supervisor report</h2>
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
                        : `${selected.blockers.length} prerequisite${selected.blockers.length === 1 ? "" : "s"} remaining`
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

              {selected.blockers.length > 0 ? (
                <div className="records">
                  {selected.blockers.map((blocker) => (
                    <div key={blocker} className="record">
                      <div className="record__main">
                        <span className="person__name">{blocker}</span>
                      </div>
                      <div className="record__end">
                        <StatusBadge status="pending" label="Required" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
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
                <span className="kv__key">Supervisor report</span>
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
                      {isCurrent && (
                        <StatusBadge status="submitted" label="Viewing" />
                      )}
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
