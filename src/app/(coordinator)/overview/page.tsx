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

type OverviewRoleKey = "coordinator" | "student" | "staff" | "committee";

interface OverviewRoleTab {
  key: OverviewRoleKey;
  label: string;
}

const OVERVIEW_ROLE_ORDER: readonly OverviewRoleTab[] = [
  { key: "coordinator", label: "Coordinator" },
  { key: "student", label: "Student" },
  { key: "staff", label: "Staff" },
  { key: "committee", label: "Committee" },
] as const;

function resolveOverviewRoles(roles: UserRole[]): OverviewRoleTab[] {
  const available = new Set<OverviewRoleKey>();
  for (const role of roles) {
    if (role === UserRole.COORDINATOR) {
      available.add("coordinator");
    } else if (role === UserRole.STUDENT) {
      available.add("student");
    } else if (role === UserRole.ADMINISTRATOR || role === UserRole.SECRETARY) {
      available.add("staff");
    } else if (
      role === UserRole.COMMITTEE_PRESIDENT ||
      role === UserRole.COMMITTEE_MEMBER
    ) {
      available.add("committee");
    }
  }
  const ordered = OVERVIEW_ROLE_ORDER.filter((tab) => available.has(tab.key));
  return ordered.length > 0 ? ordered : [{ key: "student", label: "Student" }];
}

function resolveActiveRole(
  tabs: OverviewRoleTab[],
  requested?: string,
): OverviewRoleKey {
  if (requested) {
    const match = tabs.find((tab) => tab.key === requested.toLowerCase());
    if (match) {
      return match.key;
    }
  }
  return tabs[0].key;
}

function RoleTabs({
  tabs,
  activeRole,
}: {
  tabs: OverviewRoleTab[];
  activeRole: OverviewRoleKey;
}) {
  if (tabs.length < 2) {
    return null;
  }

  return (
    <nav
      className="tabs"
      aria-label="Overview role"
      style={{ marginBlockEnd: "var(--space-4)" }}
    >
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          className="tab"
          href={`/overview?role=${tab.key}`}
          aria-pressed={activeRole === tab.key}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

async function CoordinatorOverview({ userId }: { userId: string }) {
  const [profile, proposals, milestones, slots, submissions] =
    await Promise.all([
      findIdentityProfile(userId),
      listCoordinatorProposals(userId),
      listMilestonesForCoordinator(userId),
      prisma.defenseSlot.findMany({
        where: {
          OR: [
            { thesis: { coordinator: { userId } } },
            { committee: { members: { some: { userId } } } },
          ],
        },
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
      prisma.submission.findMany({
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
            select: { version: true, createdAt: true },
          },
          reviews: {
            orderBy: { version: "desc" },
            take: 1,
            select: { version: true, decision: true },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 20,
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
  const draftsAwaitingReview = submissions
    .filter((submission) => {
      const latestFile = submission.fileVersions[0];
      if (!latestFile) {
        return false;
      }
      const latestReview = submission.reviews[0];
      return !latestReview || latestReview.version < latestFile.version;
    })
    .slice(0, 5);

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
            <Metric
              label="Drafts to review"
              value={draftsAwaitingReview.length}
            />
          </div>

          <section className="section">
            <div className="section__head">
              <h2 className="section__label">Drafts awaiting review</h2>
              <Link className="btn btn--ghost btn--sm" href="/review">
                Open review
              </Link>
            </div>

            {draftsAwaitingReview.length === 0 ? (
              <EmptyState
                title="No drafts awaiting review"
                text="Uploaded student thesis drafts that have not been reviewed yet appear here."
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
                          sub={`${draft.title} · v${latestFile?.version ?? 1}`}
                        />
                      </div>
                      <div className="record__end">
                        <StatusBadge
                          status="submitted"
                          label="Needs review"
                          tone="warning"
                        />
                        <Link
                          className="btn btn--outline btn--sm"
                          href={`/review?thesisId=${draft.thesis.id}`}
                        >
                          Review
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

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
            <p className="muted-block">
              No defense sessions scheduled for your students or committees yet.
            </p>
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
          <p className="muted-block">Your scheduled slots: {slots.length}</p>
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

  const [milestones, assignment, slot, defenseFile] = topic
    ? await Promise.all([
        listMilestonesForThesis(topic.thesisId),
        findAssignmentForThesis(topic.thesisId, userId),
        prisma.defenseSlot.findUnique({
          where: { thesisId: topic.thesisId },
          select: {
            date: true,
            startTime: true,
            room: true,
            gradingSession: { select: { state: true } },
          },
        }),
        prisma.defenseFile.findUnique({
          where: { thesisId: topic.thesisId },
          select: { state: true },
        }),
      ])
    : [[], null, null, null];

  const doneCount = milestones.filter((m) => m.state === "COMPLETED").length;
  const openMilestones = milestones
    .filter((m) => m.state === "PENDING")
    .slice(0, 4);
  const approved = topic?.state === "APPROVED";
  const isGraded = slot?.gradingSession?.state === "CLOSED";
  const stage = !approved
    ? 0
    : slot || defenseFile?.state === "VERIFIED"
      ? 2
      : 1;

  const steps: Array<{
    number: number;
    title: string;
    detail: string;
    state: "done" | "active" | "pending";
  }> = [
    {
      number: 1,
      title: "Topic",
      detail: !topic
        ? "Not submitted"
        : topic.state === "CHANGES_REQUESTED"
          ? "Changes requested"
          : approved
            ? "Approved"
            : topic.state === "REJECTED"
              ? "Rejected"
              : "Awaiting decision",
      state: stage > 0 ? "done" : "active",
    },
    {
      number: 2,
      title: "Supervision",
      detail: approved
        ? milestones.length > 0
          ? `${doneCount} of ${milestones.length} milestones done`
          : "In progress"
        : "Starts after approval",
      state: stage > 1 ? "done" : stage === 1 ? "active" : "pending",
    },
    {
      number: 3,
      title: "Defense",
      detail: isGraded
        ? "Final grade published"
        : slot
          ? `${slot.date.toISOString().slice(0, 10)}, ${slot.startTime}, Room ${slot.room}`
          : defenseFile?.state === "VERIFIED"
            ? "Dossier verified"
            : "Not scheduled",
      state: isGraded ? "done" : stage === 2 ? "active" : "pending",
    },
  ];

  const nextAction = !topic
    ? { href: "/proposals", label: "Browse coordinators" }
    : !approved
      ? {
          href: "/proposals",
          label:
            topic.state === "CHANGES_REQUESTED"
              ? "Revise proposal"
              : "View proposal",
        }
      : isGraded
        ? { href: "/results", label: "View defense results" }
        : slot ||
            defenseFile?.state === "SUBMITTED" ||
            defenseFile?.state === "VERIFIED" ||
            defenseFile?.state === "RETURNED" ||
            (milestones.length > 0 && openMilestones.length === 0)
          ? {
              href: "/defense",
              label: slot ? "View defense details" : "Prepare defense dossier",
            }
          : { href: "/supervision", label: "Open my thesis" };

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card" aria-labelledby="student-path-heading">
          <div className="section__head">
            <h2 className="section__label" id="student-path-heading">
              Your path
            </h2>
            <Link className="btn btn--primary" href={nextAction.href}>
              {nextAction.label}
            </Link>
          </div>

          <ol className="stepper">
            {steps.map((step) => (
              <li
                key={step.title}
                className="stepper__step"
                data-state={step.state}
                aria-current={step.state === "active" ? "step" : undefined}
              >
                <div className="split">
                  <span className="person__name">
                    {step.number}. {step.title}
                  </span>
                  <StatusBadge
                    status={
                      step.state === "done"
                        ? "complete"
                        : step.state === "active"
                          ? "submitted"
                          : "pending"
                    }
                    label={
                      step.state === "done"
                        ? "Done"
                        : step.state === "active"
                          ? "Current"
                          : "Next"
                    }
                  />
                </div>
                <span className="person__sub">{step.detail}</span>
              </li>
            ))}
          </ol>
        </section>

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

async function StaffOverview() {
  const [
    submittedDossierCount,
    submittedDossiers,
    unscheduledCount,
    unscheduledTheses,
    attentionAccountCount,
    attentionAccounts,
  ] = await Promise.all([
    prisma.defenseFile.count({ where: { state: "SUBMITTED" } }),
    prisma.defenseFile.findMany({
      where: { state: "SUBMITTED" },
      include: {
        thesis: {
          select: {
            title: true,
            student: {
              select: { user: { select: { name: true, email: true } } },
            },
          },
        },
      },
      orderBy: { updatedAt: "asc" },
      take: 4,
    }),
    prisma.thesis.count({
      where: {
        defenseFile: { state: "VERIFIED" },
        defenseSlot: null,
      },
    }),
    prisma.thesis.findMany({
      where: {
        defenseFile: { state: "VERIFIED" },
        defenseSlot: null,
      },
      include: {
        student: {
          select: { user: { select: { name: true, email: true } } },
        },
      },
      orderBy: { updatedAt: "asc" },
      take: 4,
    }),
    prisma.user.count({
      where: {
        OR: [{ status: { not: "ACTIVE" } }, { emailVerified: null }],
      },
    }),
    prisma.user.findMany({
      where: {
        OR: [{ status: { not: "ACTIVE" } }, { emailVerified: null }],
      },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        emailVerified: true,
      },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
  ]);

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="metrics">
            <Metric label="Dossiers to verify" value={submittedDossierCount} />
            <Metric label="Unscheduled defenses" value={unscheduledCount} />
            <Metric
              label="Accounts needing attention"
              value={attentionAccountCount}
            />
          </div>
        </section>

        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Dossiers awaiting verification</h2>
            <Link className="btn btn--outline btn--sm" href="/dossiers">
              Open dossiers
            </Link>
          </div>

          {submittedDossiers.length === 0 ? (
            <EmptyState
              title="No dossiers awaiting verification"
              text="Submitted student defense dossiers appear here for secretary verification."
            />
          ) : (
            <div className="records">
              {submittedDossiers.map((dossier) => (
                <article key={dossier.id} className="record">
                  <div className="record__main">
                    <Person
                      name={
                        dossier.thesis.student.user.name ??
                        dossier.thesis.student.user.email
                      }
                      sub={dossier.thesis.title}
                    />
                  </div>
                  <div className="record__end">
                    <StatusBadge status="submitted" label="Submitted" />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="section__head">
            <h2 className="section__label">
              Verified theses without a defense slot
            </h2>
            <Link className="btn btn--outline btn--sm" href="/admin/schedule">
              Open schedule
            </Link>
          </div>

          {unscheduledTheses.length === 0 ? (
            <EmptyState
              title="All verified theses are scheduled"
              text="Theses with verified dossiers waiting for a committee slot appear here."
            />
          ) : (
            <div className="records">
              {unscheduledTheses.map((thesis) => (
                <article key={thesis.id} className="record">
                  <div className="record__main">
                    <Person
                      name={
                        thesis.student.user.name ?? thesis.student.user.email
                      }
                      sub={thesis.title}
                    />
                  </div>
                  <div className="record__end">
                    <StatusBadge status="approved" label="Verified" />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Inactive or unverified accounts</h2>
            <Link className="btn btn--outline btn--sm" href="/accounts">
              Manage accounts
            </Link>
          </div>

          {attentionAccounts.length === 0 ? (
            <EmptyState
              title="All accounts active and verified"
              text="Accounts that are inactive, suspended, or missing email verification appear here."
            />
          ) : (
            <div className="records">
              {attentionAccounts.map((account) => (
                <article key={account.id} className="record">
                  <div className="record__main">
                    <Person
                      name={account.name ?? account.email}
                      sub={account.email}
                    />
                  </div>
                  <div className="record__end">
                    {account.status !== "ACTIVE" ? (
                      <StatusBadge status="rejected" label={account.status} />
                    ) : (
                      <StatusBadge
                        status="pending"
                        tone="warning"
                        label="Unverified email"
                      />
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="staff-actions" title="Quick links">
          <div className="records">
            <Link className="btn btn--outline btn--sm" href="/dossiers">
              Verify dossiers ({submittedDossierCount})
            </Link>
            <Link className="btn btn--outline btn--sm" href="/admin/schedule">
              Schedule defenses ({unscheduledCount})
            </Link>
            <Link className="btn btn--outline btn--sm" href="/accounts">
              Review accounts ({attentionAccountCount})
            </Link>
          </div>
        </Panel>
      </aside>
    </div>
  );
}

async function CommitteeOverview({ userId }: { userId: string }) {
  const [memberships, assignedSlots] = await Promise.all([
    prisma.committeeMember.findMany({
      where: { userId },
      include: { committee: { select: { id: true, name: true } } },
    }),
    prisma.defenseSlot.findMany({
      where: {
        committee: {
          members: { some: { userId } },
        },
      },
      include: {
        committee: { select: { name: true } },
        thesis: {
          select: {
            title: true,
            student: {
              select: { user: { select: { name: true, email: true } } },
            },
          },
        },
        gradingSession: {
          select: {
            id: true,
            state: true,
            finalAverage: true,
          },
        },
      },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      take: 12,
    }),
  ]);

  const openSessions = assignedSlots.filter(
    (slot) => slot.gradingSession?.state === "OPEN",
  );
  const upcomingSlots = assignedSlots.filter(
    (slot) => slot.status !== "CANCELLED",
  );

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="metrics">
            <Metric label="Assigned defenses" value={upcomingSlots.length} />
            <Metric label="Open grading sessions" value={openSessions.length} />
            <Metric label="Committees" value={memberships.length} />
          </div>

          <section className="section">
            <div className="section__head">
              <h2 className="section__label">Open grading sessions</h2>
              <Link className="btn btn--ghost btn--sm" href="/gradebook">
                Open gradebook
              </Link>
            </div>

            {openSessions.length === 0 ? (
              <EmptyState
                title="No open grading sessions"
                text="Active defense grading sessions for your committees appear here."
              />
            ) : (
              <div className="records">
                {openSessions.map((slot) => (
                  <article key={slot.id} className="record">
                    <div className="record__main">
                      <Person
                        name={
                          slot.thesis?.student.user.name ??
                          slot.thesis?.student.user.email ??
                          "Unassigned thesis"
                        }
                        sub={`${slot.thesis?.title ?? "Defense slot"} · ${slot.startTime}, Room ${slot.room}`}
                      />
                    </div>
                    <div className="record__end">
                      <StatusBadge status="submitted" label="Open" />
                      <Link
                        className="btn btn--primary btn--sm"
                        href={`/gradebook?slotId=${slot.id}`}
                      >
                        Grade
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="section">
            <div className="section__head">
              <h2 className="section__label">Assigned defense slots</h2>
            </div>

            {upcomingSlots.length === 0 ? (
              <EmptyState
                title="No defense slots assigned"
                text="Defense sessions assigned to your committees appear here."
              />
            ) : (
              <div className="records">
                {upcomingSlots.map((slot) => (
                  <article key={slot.id} className="record record--dated">
                    <div className="record__main">
                      <span className="person__name">
                        {slot.thesis?.student.user.name ?? "Unassigned slot"}
                      </span>
                      <span className="person__sub">
                        {slot.startTime}–{slot.endTime} ·{" "}
                        {slot.committee?.name ?? "Committee"} · Room {slot.room}
                      </span>
                    </div>
                    <div className="record__end">
                      <DateChip date={slot.date} />
                      <Link
                        className="btn btn--outline btn--sm"
                        href={`/gradebook?slotId=${slot.id}`}
                      >
                        Gradebook
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="committee-memberships" title="Your committees">
          {memberships.length === 0 ? (
            <p className="muted-block">
              You are not assigned to a defense committee yet.
            </p>
          ) : (
            <div className="records">
              {memberships.map((membership) => (
                <div key={membership.id} className="record">
                  <div className="record__main">
                    <span className="person__name">
                      {membership.committee.name}
                    </span>
                  </div>
                  <StatusBadge
                    status={
                      membership.role === "PRESIDENT" ? "approved" : "submitted"
                    }
                    label={
                      membership.role === "PRESIDENT" ? "President" : "Member"
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </Panel>
      </aside>
    </div>
  );
}

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const resolvedParams = await searchParams;
  const roleTabs = resolveOverviewRoles(user.roles);
  const activeRole = resolveActiveRole(roleTabs, resolvedParams.role);

  return (
    <>
      <RoleTabs tabs={roleTabs} activeRole={activeRole} />
      {activeRole === "coordinator" && <CoordinatorOverview userId={user.id} />}
      {activeRole === "student" && <StudentOverview userId={user.id} />}
      {activeRole === "staff" && <StaffOverview />}
      {activeRole === "committee" && <CommitteeOverview userId={user.id} />}
    </>
  );
}
