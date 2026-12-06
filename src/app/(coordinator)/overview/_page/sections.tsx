import React from "react";
import Link from "next/link";
import { DateChip } from "@/core/ui/date-chip";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Metric } from "@/core/ui/metric";
import { Person } from "@/core/ui/person";
import { BrailleBar } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import type { listCoordinatorProposals } from "@/features/proposals/data/proposal-repository";
import type { listMilestonesForCoordinator } from "@/features/supervision/data/milestone-repository";
import type { loadPendingDrafts } from "./data";

type ProposalRow = Awaited<ReturnType<typeof listCoordinatorProposals>>[number];
type MilestoneRow = Awaited<
  ReturnType<typeof listMilestonesForCoordinator>
>[number];
type DraftRow = Awaited<ReturnType<typeof loadPendingDrafts>>[number];

export function CapacityMetrics({
  used,
  quota,
  pendingCount,
  openDeadlineCount,
}: {
  used: number;
  quota: number;
  pendingCount: number;
  openDeadlineCount: number;
}) {
  return (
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
        <Metric label="Requests to review" value={pendingCount} />
        <Metric label="Open deadlines" value={openDeadlineCount} />
      </div>
    </section>
  );
}

export function RequestsSection({ pending }: { pending: ProposalRow[] }) {
  return (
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
  );
}

function DraftRecord({ draft }: { draft: DraftRow }) {
  const latestFile = draft.fileVersions[0];
  const studentName =
    draft.thesis.student.user.name ?? draft.thesis.student.user.email;
  return (
    <article className="record">
      <div className="record__main">
        <Person
          name={studentName}
          sub={`${draft.title}, v${latestFile?.version ?? 1}`}
        />
      </div>
      <div className="record__end">
        <StatusBadge status="submitted" label="Needs review" tone="info" />
        <Link
          className="btn btn--tonal btn--sm"
          href={`/students?tab=feedback&thesisId=${encodeURIComponent(draft.thesis.id)}`}
        >
          Review draft
        </Link>
      </div>
    </article>
  );
}

export function DraftsSection({ drafts }: { drafts: DraftRow[] }) {
  return (
    <section className="card">
      <div className="section__head">
        <h2 className="section__label">Drafts awaiting review</h2>
        <Link className="btn btn--sm" href="/students?tab=feedback">
          Open Chapter Feedback
        </Link>
      </div>

      {drafts.length === 0 ? (
        <EmptyState
          title="No drafts awaiting review"
          text="Uploaded student thesis drafts waiting for feedback appear here."
        />
      ) : (
        <div className="records">
          {drafts.map((draft) => (
            <DraftRecord key={draft.id} draft={draft} />
          ))}
        </div>
      )}
    </section>
  );
}

export function DeadlinesSection({
  openCount,
  visibleDue,
}: {
  openCount: number;
  visibleDue: MilestoneRow[];
}) {
  return (
    <section className="card">
      <div className="section__head">
        <h2 className="section__label">Upcoming student deadlines</h2>
        <span className="section__count">
          {openCount} {openCount === 1 ? "open deadline" : "open deadlines"}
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
  );
}
