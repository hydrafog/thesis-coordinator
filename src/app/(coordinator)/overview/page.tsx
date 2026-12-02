import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { prisma } from "@/core/db/prisma";
import { DateChip } from "@/core/ui/date-chip";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Metric } from "@/core/ui/metric";
import { Panel } from "@/core/ui/panel";
import { Person } from "@/core/ui/person";
import { PlacesMeter } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import { findIdentityProfile } from "@/features/identity/data/user-repository";
import {
  listCoordinatorProposals,
  listStudentProposals,
} from "@/features/proposals/data/proposal-repository";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import { findAssignmentForThesis } from "@/features/supervision/data/assignment-repository";
import {
  listMilestonesForCoordinator,
  listMilestonesForThesis,
} from "@/features/supervision/data/milestone-repository";

export const dynamic = "force-dynamic";

async function CoordinatorOverview({ userId }: { userId: string }) {
  const [profile, proposals, milestones, slots] = await Promise.all([
    findIdentityProfile(userId),
    listCoordinatorProposals(userId),
    listMilestonesForCoordinator(userId),
    prisma.defenseSlot.findMany({
      include: {
        thesis: {
          include: {
            student: {
              include: { user: { select: { name: true, email: true } } },
            },
          },
        },
        committee: { select: { name: true } },
      },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      take: 4,
    }),
  ]);

  const quota = profile?.coordinatorProfile?.quota ?? 6;
  const used = profile?.coordinatorProfile?.acceptedCount ?? 0;
  const pending = proposals.filter(
    (p) => p.state === "SUBMITTED" || p.state === "CHANGES_REQUESTED",
  );
  const openMilestones = milestones
    .filter((m) => m.state === "PENDING")
    .slice(0, 4);

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="metrics">
            <Metric
              label="Supervised"
              value={used}
              unit={`of ${quota}`}
              meter={<PlacesMeter used={used} max={quota} />}
            />
            <Metric label="Awaiting decision" value={pending.length} />
            <Metric label="Open milestones" value={openMilestones.length} />
          </div>

          <section className="section">
            <div className="section__head">
              <h2 className="section__label">Needs a decision</h2>
              <Link className="btn btn--ghost btn--sm" href="/students">
                Open students
              </Link>
            </div>

            {pending.length === 0 ? (
              <EmptyState
                title="No proposals awaiting a decision"
                text="New topic proposals appear here when students submit them."
              />
            ) : (
              <div className="records">
                {pending.map((proposal) => (
                  <article key={proposal.id} className="record">
                    <div className="record__main">
                      <Person
                        name={proposal.studentName}
                        sub={proposal.title}
                      />
                    </div>
                    <div className="record__end">
                      <StatusBadge
                        status={proposalStateToBadge(proposal.state)}
                      />
                      <Link
                        className="btn btn--ghost btn--icon btn--sm"
                        href="/students"
                        title="Review proposal"
                      >
                        <Icon name="document-2-line" small />
                        <span className="sr-only">Review proposal</span>
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="section">
            <div className="section__head">
              <h2 className="section__label">Next milestones</h2>
            </div>

            {openMilestones.length === 0 ? (
              <EmptyState
                title="No open milestones"
                text="Milestones for supervised students appear here until they are complete."
              />
            ) : (
              <div className="records">
                {openMilestones.map((milestone) => (
                  <article key={milestone.id} className="record record--dated">
                    <div className="record__main">
                      <span className="person__name">{milestone.title}</span>
                      <span className="person__sub">
                        {milestone.studentName}
                      </span>
                    </div>
                    <DateChip date={milestone.dueAt} />
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="defenses" title="Defenses">
          {slots.length === 0 ? (
            <p className="muted-block">No defense sessions scheduled yet.</p>
          ) : (
            <div className="activity">
              {slots.map((slot) => (
                <article key={slot.id} className="record record--dated">
                  <div className="record__main">
                    <span className="person__name">
                      {slot.thesis?.student.user.name ?? "Unassigned slot"}
                    </span>
                    <span className="person__sub">
                      {slot.startTime}, {slot.committee?.name ?? "Committee"},
                      Room {slot.room}
                    </span>
                  </div>
                  <DateChip date={slot.date} />
                </article>
              ))}
            </div>
          )}
          <p className="muted-block">Published slots: {slots.length}</p>
        </Panel>
      </aside>
    </div>
  );
}

async function StudentOverview({ userId }: { userId: string }) {
  const proposals = await listStudentProposals(userId);
  const topic =
    proposals.find(
      (p) =>
        p.state === "APPROVED" ||
        p.state === "SUBMITTED" ||
        p.state === "CHANGES_REQUESTED",
    ) ??
    proposals[0] ??
    null;

  const [milestones, assignment, slot] = topic
    ? await Promise.all([
        listMilestonesForThesis(topic.thesisId),
        findAssignmentForThesis(topic.thesisId, userId),
        prisma.defenseSlot.findUnique({
          where: { thesisId: topic.thesisId },
          select: { date: true, startTime: true, room: true },
        }),
      ])
    : [[], null, null];

  const doneCount = milestones.filter((m) => m.state === "COMPLETED").length;
  const openMilestones = milestones
    .filter((m) => m.state === "PENDING")
    .slice(0, 4);
  const approved = topic?.state === "APPROVED";
  const stage = !approved ? 0 : slot ? 2 : 1;

  const steps = [
    {
      title: "Topic approval",
      detail: !topic
        ? "Not submitted"
        : topic.state === "CHANGES_REQUESTED"
          ? "Changes requested"
          : approved
            ? "Approved"
            : topic.state === "REJECTED"
              ? "Rejected"
              : "Awaiting decision",
    },
    {
      title: "Supervision",
      detail: approved
        ? milestones.length > 0
          ? `${doneCount} of ${milestones.length} milestones done`
          : "No milestones assigned"
        : "Starts after approval",
    },
    {
      title: "Defense",
      detail: slot
        ? `${slot.date.toISOString().slice(0, 10)}, ${slot.startTime}, Room ${slot.room}`
        : "Not scheduled",
    },
  ];

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="split">
            <StatusBadge
              status={topic ? proposalStateToBadge(topic.state) : "draft"}
            />
            {assignment && (
              <a
                className="btn btn--outline btn--sm"
                href={assignment.downloadUrl}
              >
                <Icon name="document-2-line" small />
                <span>Assignment PDF</span>
              </a>
            )}
          </div>

          <h2 className="card__title">
            {topic ? topic.title : "Choose a coordinator"}
          </h2>
          <p className="card__lead">
            {topic
              ? topic.description
              : "Browse coordinators by research area and open places, then submit your bachelor thesis proposal."}
          </p>

          <div className="cluster">
            {!topic ? (
              <Link className="btn btn--primary" href="/proposals">
                Browse coordinators
              </Link>
            ) : approved ? (
              <Link className="btn btn--primary" href="/supervision">
                Open my thesis
              </Link>
            ) : (
              <Link className="btn btn--primary" href="/proposals">
                {topic.state === "CHANGES_REQUESTED"
                  ? "Revise proposal"
                  : "View proposal"}
              </Link>
            )}
          </div>

          <section className="section">
            <div className="section__head">
              <h3 className="section__label">Your path</h3>
            </div>
            <ol className="records">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="record"
                  aria-current={index === stage ? "step" : undefined}
                >
                  <div className="record__main">
                    <span className="person__name">{step.title}</span>
                    <span className="person__sub">{step.detail}</span>
                  </div>
                  <StatusBadge
                    status={
                      index < stage
                        ? "complete"
                        : index === stage
                          ? "submitted"
                          : "pending"
                    }
                    label={
                      index < stage
                        ? "Done"
                        : index === stage
                          ? "Current"
                          : "Next"
                    }
                  />
                </li>
              ))}
            </ol>
          </section>
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="supervisor" title="Supervisor">
          {topic ? (
            <div className="record">
              <div className="record__main">
                <Person
                  name={topic.coordinatorName}
                  sub={topic.coordinatorResearchAreas}
                />
              </div>
              {approved && (
                <Link className="btn btn--sm" href="/messages">
                  Open chat
                </Link>
              )}
            </div>
          ) : (
            <p className="muted-block">Choose a coordinator to get started.</p>
          )}
        </Panel>

        <Panel id="deadlines" title="Deadlines">
          {openMilestones.length > 0 ? (
            <div className="records">
              {openMilestones.map((item) => (
                <div key={item.id} className="record record--dated">
                  <div className="record__main">
                    <span className="person__name">{item.title}</span>
                  </div>
                  <DateChip date={item.dueAt} />
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-block">
              {approved
                ? "No open deadlines."
                : "Milestones appear after topic approval."}
            </p>
          )}
        </Panel>
      </aside>
    </div>
  );
}

export default async function OverviewPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  if (user.roles.includes(UserRole.COORDINATOR)) {
    return <CoordinatorOverview userId={user.id} />;
  }

  return <StudentOverview userId={user.id} />;
}
