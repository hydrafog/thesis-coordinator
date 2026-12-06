import React from "react";
import Link from "next/link";
import { EmptyState } from "@/core/ui/empty-state";
import { StatusBadge } from "@/core/ui/status-badge";
import type { listStudentProposals } from "@/features/proposals/data/proposal-repository";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import type { StudentWorkspace } from "@/features/submissions/service/submission-service";
import {
  NewDraftButton,
  UploadNewVersionButton,
} from "@/features/submissions/presentation/supervision-upload-controls";
import { VersionList } from "@/features/submissions/presentation/version-list";
import type { findAssignmentForThesis } from "@/features/supervision/data/assignment-repository";
import type { listMilestonesForThesis } from "@/features/supervision/data/milestone-repository";
import { StudentThesisView } from "@/features/supervision/presentation/student/thesis-view";
import type { findThesisDetail } from "./data";

type ProposalRow = Awaited<ReturnType<typeof listStudentProposals>>[number];
type ThesisDetail = Awaited<ReturnType<typeof findThesisDetail>>;
type Assignment = Awaited<ReturnType<typeof findAssignmentForThesis>>;
type Milestones = Awaited<ReturnType<typeof listMilestonesForThesis>>;

function ActiveProposalCard({
  activeProposal,
}: {
  activeProposal: ProposalRow;
}) {
  return (
    <main className="stack" id="main">
      <section className="card">
        <div className="card__head">
          <h2 className="card__title">{activeProposal.title}</h2>
          <StatusBadge status={proposalStateToBadge(activeProposal.state)} />
        </div>
        <p className="card__lead">
          {activeProposal.state === "CHANGES_REQUESTED"
            ? activeProposal.lastDecision?.reason ||
              "Your advisor asked for edits before approving this topic."
            : `Sent to ${activeProposal.coordinatorName}. Milestones and draft uploads open once your advisor approves the topic.`}
        </p>
        <div className="cluster">
          <Link className="btn btn--primary" href="/proposals">
            {activeProposal.state === "CHANGES_REQUESTED"
              ? "Revise proposal"
              : "View proposal & advisors"}
          </Link>
        </div>
      </section>
    </main>
  );
}

function StartThesisCard() {
  return (
    <main id="main">
      <section className="card">
        <EmptyState
          title="Start your thesis"
          text="Find an advisor with open spots and send your topic proposal."
          action={
            <Link className="btn btn--primary" href="/proposals">
              Find an advisor
            </Link>
          }
        />
      </section>
    </main>
  );
}

export function NoWorkspaceView({ proposals }: { proposals: ProposalRow[] }) {
  const activeProposal =
    proposals.find(
      (p) => p.state === "SUBMITTED" || p.state === "CHANGES_REQUESTED",
    ) ?? null;

  if (activeProposal) {
    return <ActiveProposalCard activeProposal={activeProposal} />;
  }

  return <StartThesisCard />;
}

function DraftsSection({
  workspace,
  maxBytes,
}: {
  workspace: StudentWorkspace;
  maxBytes: number;
}) {
  return (
    <section className="card">
      <div className="section__head">
        <div className="cluster">
          <h2 className="section__label">Uploaded drafts &amp; feedback</h2>
          <span className="section__count">
            {workspace.submissions.length}{" "}
            {workspace.submissions.length === 1 ? "draft" : "drafts"}
          </span>
        </div>
        <NewDraftButton
          thesisId={workspace.thesisId}
          milestones={workspace.milestones}
          maxBytes={maxBytes}
        />
      </div>
      <p className="muted-block">PDF or ZIP up to 50 MB.</p>
      <VersionList
        submissions={workspace.submissions}
        renderActions={(submission) =>
          submission.state === "LOCKED" ? null : (
            <UploadNewVersionButton
              thesisId={workspace.thesisId}
              submissionId={submission.id}
              submissionTitle={submission.title}
              nextVersion={(submission.latestVersion ?? 0) + 1}
              maxBytes={maxBytes}
            />
          )
        }
      />
    </section>
  );
}

function resolveAdvisorName(thesisDetail: ThesisDetail): string {
  return (
    thesisDetail?.coordinator?.user.name ??
    thesisDetail?.coordinator?.user.email ??
    "Advisor"
  );
}

export function SupervisionThesisView({
  studentFirstName,
  workspace,
  maxBytes,
  thesisDetail,
  assignment,
  milestones,
}: {
  studentFirstName?: string;
  workspace: StudentWorkspace;
  maxBytes: number;
  thesisDetail: ThesisDetail;
  assignment: Assignment;
  milestones: Milestones;
}) {
  const latestProposal = thesisDetail?.proposals[0] ?? null;
  const advisorName = resolveAdvisorName(thesisDetail);

  const draftsSection = (
    <DraftsSection workspace={workspace} maxBytes={maxBytes} />
  );

  return (
    <StudentThesisView
      studentFirstName={studentFirstName}
      thesisTitle={thesisDetail?.title ?? "My Thesis"}
      description={
        latestProposal?.description ?? thesisDetail?.description ?? ""
      }
      objectives={latestProposal?.objectives}
      technologies={latestProposal?.technologies}
      advisorName={advisorName}
      advisorResearch={thesisDetail?.coordinator?.researchAreas}
      advisorUsed={thesisDetail?.coordinator?.acceptedCount ?? 0}
      advisorQuota={thesisDetail?.coordinator?.quota ?? 6}
      assignmentDownloadUrl={assignment?.downloadUrl ?? null}
      milestones={milestones}
      submissions={workspace.submissions}
      draftsSection={draftsSection}
    />
  );
}
