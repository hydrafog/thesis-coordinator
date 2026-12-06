import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { defaultHomePathForRoles } from "@/core/auth/domain";
import { getSessionUser } from "@/core/auth/session";
import { prisma } from "@/core/db/prisma";
import { DateChip } from "@/core/ui/date-chip";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Metric } from "@/core/ui/metric";
import { Person } from "@/core/ui/person";
import { BrailleBar } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import { findIdentityProfile } from "@/features/identity/data/user-repository";
import { listCoordinatorProposals } from "@/features/proposals/data/proposal-repository";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import { listMilestonesForCoordinator } from "@/features/supervision/data/milestone-repository";

export const dynamic = "force-dynamic";

async function loadPendingDrafts(userId: string) {
  const submissions = await prisma.submission.findMany({
    where: {
      thesis: { coordinator: { userId } },
      fileVersions: { some: {} },
    },
    include: {
      thesis: {
        select: {
          id: true,
          title: true,
          student: {
            select: {
              user: { select: { name: true, email: true } },
            },
          },
        },
      },
      fileVersions: {
        orderBy: { version: "desc" },
        take: 1,
        select: { version: true },
      },
      reviews: {
        orderBy: { version: "desc" },
        take: 1,
        select: { version: true },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  return submissions
    .filter((submission) => {
      const latestFile = submission.fileVersions[0];
      if (!latestFile) {
        return false;
      }
      const latestReview = submission.reviews[0];
      return !latestReview || latestReview.version < latestFile.version;
    })
    .slice(0, 5);
}

export default async function OverviewPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  if (!user.roles.includes(UserRole.COORDINATOR)) {
    const target = defaultHomePathForRoles(user.roles);
    if (target !== "/overview") {
      redirect(target);
    }
  }

  const [profile, proposals, milestones, draftsAwaitingReview] =
    await Promise.all([
      findIdentityProfile(user.id),
      listCoordinatorProposals(user.id),
      listMilestonesForCoordinator(user.id),
      loadPendingDrafts(user.id),
    ]);

  const quota = profile?.coordinatorProfile?.quota ?? 6;
  const used = profile?.coordinatorProfile?.acceptedCount ?? 0;
  const pending = proposals.filter(
    (p) => p.state === "SUBMITTED" || p.state === "CHANGES_REQUESTED",
  );
  const allOpenMilestones = milestones.filter((m) => m.state === "PENDING");
  const visibleDue = allOpenMilestones.slice(0, 5);

  return (
    <main className="stack" id="main">
      <section className="card">
        <div className="metrics">
          <Metric
            label="Current students"
            value={used}
            unit={`of ${quota}`}
            meter={
              <BrailleBar
                label={`${used} of ${quota} spots filled`}
                value={used}
                max={quota}
              />
            }
          />
          <Metric label="Requests to review" value={pending.length} />
          <Metric label="Open deadlines" value={allOpenMilestones.length} />
        </div>
      </section>

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Requests awaiting decision</h2>
          <Link className="btn btn--sm" href="/students">
            Open My Students
          </Link>
        </div>

        {pending.length === 0 ? (
          <EmptyState
            title="No requests waiting for a decision"
            text="New student topic requests appear here when submitted."
          />
        ) : (
          <div className="records">
            {pending.map((proposal) => (
              <article key={proposal.id} className="record">
                <div className="record__main">
                  <Person name={proposal.studentName} sub={proposal.title} />
                </div>
                <div className="record__end">
                  <StatusBadge status={proposalStateToBadge(proposal.state)} />
                  <Link
                    className="btn btn--sm"
                    href={`/students?proposalId=${encodeURIComponent(proposal.id)}`}
                  >
                    <Icon name="layout-rightbar-open-line" small />
                    <span>View details</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Drafts awaiting review</h2>
          <Link className="btn btn--sm" href="/students?tab=feedback">
            Open Chapter Feedback
          </Link>
        </div>

        {draftsAwaitingReview.length === 0 ? (
          <EmptyState
            title="No drafts awaiting review"
            text="Uploaded student thesis drafts waiting for feedback appear here."
          />
        ) : (
          <div className="records">
            {draftsAwaitingReview.map((draft) => {
              const latestFile = draft.fileVersions[0];
              const studentName =
                draft.thesis.student.user.name ??
                draft.thesis.student.user.email;
              return (
                <article key={draft.id} className="record">
                  <div className="record__main">
                    <Person
                      name={studentName}
                      sub={`${draft.title}, v${latestFile?.version ?? 1}`}
                    />
                  </div>
                  <div className="record__end">
                    <StatusBadge
                      status="submitted"
                      label="Needs review"
                      tone="info"
                    />
                    <Link
                      className="btn btn--tonal btn--sm"
                      href={`/students?tab=feedback&thesisId=${encodeURIComponent(draft.thesis.id)}`}
                    >
                      Review draft
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Upcoming student deadlines</h2>
          <span className="section__count">
            {allOpenMilestones.length}{" "}
            {allOpenMilestones.length === 1
              ? "open deadline"
              : "open deadlines"}
          </span>
        </div>

        {visibleDue.length === 0 ? (
          <EmptyState
            title="No upcoming student deadlines"
            text="Add a deadline in My Students to track student progress."
          />
        ) : (
          <div className="records">
            {visibleDue.map((milestone) => (
              <article key={milestone.id} className="record">
                <div className="record__main">
                  <span className="person__name">{milestone.title}</span>
                  <span className="person__sub">{milestone.studentName}</span>
                </div>
                <DateChip date={milestone.dueAt} />
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
