import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { getMaxUploadBytes } from "@/core/config/app-config";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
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
  const [milestones, assignment] = workspace
    ? await Promise.all([
        listMilestonesForThesis(workspace.thesisId),
        findAssignmentForThesis(workspace.thesisId, user.id),
      ])
    : [[], null];

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <div className="split">
          <div>
            <h1 className="card__title">My thesis &amp; drafts</h1>
            <p className="muted">
              Track milestones, download your signed assignment PDF, upload
              thesis drafts, and read your supervisor&apos;s feedback.
            </p>
          </div>
          {assignment && (
            <a
              className="btn btn--outline btn--sm"
              href={assignment.downloadUrl}
            >
              <Icon name="document-2-line" small />
              <span>Signed Assignment PDF</span>
            </a>
          )}
        </div>

        {!workspace ? (
          <EmptyState
            title="No thesis yet"
            text="Drafts and milestones open once you have a thesis with an approved supervisor."
          />
        ) : (
          <>
            <section className="card">
              <div className="section__head">
                <h2 className="section__label">Milestones &amp; deadlines</h2>
                <span className="section__count">
                  {milestones.filter((m) => m.state === "COMPLETED").length} of{" "}
                  {milestones.length} completed
                </span>
              </div>
              <MilestoneList milestones={milestones} canToggle />
            </section>

            <section className="card">
              <h2 className="card__title">New draft</h2>
              <UploadForm
                thesisId={workspace.thesisId}
                milestones={workspace.milestones}
                maxBytes={maxBytes}
              />
            </section>

            <section className="card">
              <h2 className="card__title">Versions and feedback</h2>
              <VersionList
                submissions={workspace.submissions}
                renderActions={(submission) =>
                  submission.state === "LOCKED" ? null : (
                    <details>
                      <summary>Upload a new version</summary>
                      <UploadForm
                        thesisId={workspace.thesisId}
                        submissionId={submission.id}
                        milestones={[]}
                        maxBytes={maxBytes}
                      />
                    </details>
                  )
                }
              />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
