import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { getMaxUploadBytes } from "@/core/config/app-config";
import { prisma } from "@/core/db/prisma";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Panel } from "@/core/ui/panel";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import { loadStudentWorkspace } from "@/features/submissions/service/submission-service";
import { UploadForm } from "@/features/submissions/presentation/upload-form";
import { VersionList } from "@/features/submissions/presentation/version-list";
import { findAssignmentForThesis } from "@/features/supervision/data/assignment-repository";
import { listMilestonesForThesis } from "@/features/supervision/data/milestone-repository";
import { MilestoneList } from "@/features/supervision/presentation/milestone-list";

export const dynamic = "force-dynamic";

export default async function SupervisionPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }
  const workspace = await loadStudentWorkspace(user);
  const maxBytes = getMaxUploadBytes();
  const [milestones, assignment, thesisDetail] = workspace
    ? await Promise.all([
        listMilestonesForThesis(workspace.thesisId),
        findAssignmentForThesis(workspace.thesisId, user.id),
        prisma.thesis.findUnique({
          where: { id: workspace.thesisId },
          include: {
            coordinator: {
              include: {
                user: { select: { name: true, email: true } },
              },
            },
            proposals: {
              orderBy: { updatedAt: "desc" },
              take: 1,
            },
          },
        }),
      ])
    : [[], null, null];

  if (!workspace) {
    return (
      <main id="main">
        <section className="card">
          <EmptyState
            title="No thesis yet"
            text="Drafts and milestones open once a coordinator approves your thesis proposal."
            action={
              <Link className="btn btn--primary" href="/proposals">
                Browse coordinators
              </Link>
            }
          />
        </section>
      </main>
    );
  }

  const latestProposal = thesisDetail?.proposals[0] ?? null;
  const completedCount = milestones.filter(
    (m) => m.state === "COMPLETED",
  ).length;
  const hasLockedFinal = workspace.submissions.some(
    (s) => s.state === "LOCKED",
  );
  const coordinatorName =
    thesisDetail?.coordinator?.user.name ??
    thesisDetail?.coordinator?.user.email ??
    "Coordinator";

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        {thesisDetail && (
          <section className="card">
            <div className="section__head">
              <h2 className="section__label">Topic</h2>
              <StatusBadge status="approved" />
            </div>

            <h3 className="card__title">{thesisDetail.title}</h3>

            <dl className="kv">
              <div className="kv__row">
                <dt className="kv__key">Description</dt>
                <dd className="kv__value">
                  {latestProposal?.description ?? thesisDetail.description}
                </dd>
              </div>
              {latestProposal?.objectives && (
                <div className="kv__row">
                  <dt className="kv__key">Objectives</dt>
                  <dd className="kv__value">{latestProposal.objectives}</dd>
                </div>
              )}
              {latestProposal?.technologies && (
                <div className="kv__row">
                  <dt className="kv__key">Technologies</dt>
                  <dd className="kv__value">{latestProposal.technologies}</dd>
                </div>
              )}
            </dl>

            <section className="section">
              <div className="section__head">
                <h2 className="section__label">Milestones</h2>
                <span className="section__count">
                  {completedCount} of {milestones.length} completed
                </span>
              </div>
              <MilestoneList milestones={milestones} canToggle />
            </section>
          </section>
        )}

        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Upload new draft</h2>
            <span className="section__count">PDF or ZIP</span>
          </div>
          <UploadForm
            thesisId={workspace.thesisId}
            milestones={workspace.milestones}
            maxBytes={maxBytes}
          />
        </section>

        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Versions and feedback</h2>
            <span className="section__count">
              {workspace.submissions.length}{" "}
              {workspace.submissions.length === 1 ? "draft" : "drafts"}
            </span>
          </div>
          <VersionList
            submissions={workspace.submissions}
            renderActions={(submission) =>
              submission.state === "LOCKED" ? null : (
                <details className="disclosure">
                  <summary className="disclosure__summary">
                    Upload a new version
                  </summary>
                  <div className="disclosure__body">
                    <UploadForm
                      thesisId={workspace.thesisId}
                      submissionId={submission.id}
                      milestones={[]}
                      maxBytes={maxBytes}
                    />
                  </div>
                </details>
              )
            }
          />
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="thesis-supervisor" title="Supervisor">
          <div className="record">
            <div className="record__main">
              <Person
                name={coordinatorName}
                sub={thesisDetail?.coordinator?.researchAreas ?? undefined}
              />
            </div>
            <Link className="btn btn--sm" href="/messages">
              Open chat
            </Link>
          </div>
        </Panel>

        <Panel id="thesis-files" title="Defense file">
          <div className="file-list">
            <div className="file-list__row">
              <span>Final thesis</span>
              <StatusBadge status={hasLockedFinal ? "complete" : "pending"} />
            </div>
            <div className="file-list__row">
              <span>Milestones</span>
              <span className="muted num">
                {completedCount} of {milestones.length} done
              </span>
            </div>
          </div>

          <div className="cluster">
            {assignment && (
              <a
                className="btn btn--outline btn--sm"
                href={assignment.downloadUrl}
              >
                <Icon name="document-2-line" small />
                <span>Signed Assignment PDF</span>
              </a>
            )}
            <Link className="btn btn--ghost btn--sm" href="/defense">
              View defense status
            </Link>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
