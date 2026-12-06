import { ProposalState } from "@prisma/client";
import { runInTransaction } from "@/core/db/transaction";
import { DomainError } from "@/core/errors/domain-error";
import {
  assertDecisionReason,
  assertProposalTransition,
} from "../domain/proposal-state";
import type {
  DecideProposalInput,
  ProposalView,
  ReviseProposalInput,
  SubmitProposalInput,
} from "../domain/proposal";
import {
  applyApproval,
  buildDecisionResult,
  loadProposalForDecision,
  recordProposalDecision,
} from "./proposal-repository/decide-steps";
import {
  applyProposalRevision,
  loadRevisableProposal,
} from "./proposal-repository/revise-steps";
import {
  assertNoActiveProposal,
  createSubmittedProposal,
  requireCoordinatorWithCapacity,
  requireStudentProfile,
} from "./proposal-repository/submit-steps";
import { loadProposalViews } from "./proposal-repository/views";

export async function listStudentProposals(
  userId: string,
): Promise<ProposalView[]> {
  return loadProposalViews({ thesis: { student: { userId } } }, "Unassigned");
}

export async function listCoordinatorProposals(
  userId: string,
): Promise<ProposalView[]> {
  return loadProposalViews(
    { thesis: { coordinator: { userId } } },
    "Coordinator",
  );
}

export interface SubmitProposalResult {
  proposalId: string;
  thesisId: string;
  coordinatorId: string;
  coordinatorEmail: string;
  coordinatorName: string;
  studentName: string;
  title: string;
}

export async function submitNewProposal(
  studentUserId: string,
  input: SubmitProposalInput,
): Promise<SubmitProposalResult> {
  return runInTransaction(async (tx) => {
    const studentProfile = await requireStudentProfile(tx, studentUserId);
    await assertNoActiveProposal(tx, studentProfile.id);
    const coordinator = await requireCoordinatorWithCapacity(
      tx,
      input.coordinatorId,
    );
    const { thesis, proposal } = await createSubmittedProposal(
      tx,
      {
        studentUserId,
        studentProfileId: studentProfile.id,
        coordinatorId: coordinator.id,
      },
      input,
    );

    return {
      proposalId: proposal.id,
      thesisId: thesis.id,
      coordinatorId: coordinator.id,
      coordinatorEmail: coordinator.user.email,
      coordinatorName: coordinator.user.name ?? coordinator.user.email,
      studentName: studentProfile.user.name ?? studentProfile.user.email,
      title: proposal.title,
    };
  });
}

export async function reviseExistingProposal(
  studentUserId: string,
  input: ReviseProposalInput,
): Promise<SubmitProposalResult> {
  return runInTransaction(async (tx) => {
    const existing = await loadRevisableProposal(
      tx,
      studentUserId,
      input.proposalId,
    );
    const updated = await applyProposalRevision(
      tx,
      studentUserId,
      existing,
      input,
    );

    const coordinator = existing.thesis.coordinator;
    if (!coordinator) {
      throw new DomainError("not_found", "Assigned coordinator not found.");
    }

    return {
      proposalId: updated.id,
      thesisId: existing.thesisId,
      coordinatorId: coordinator.id,
      coordinatorEmail: coordinator.user.email,
      coordinatorName: coordinator.user.name ?? coordinator.user.email,
      studentName:
        existing.thesis.student.user.name ?? existing.thesis.student.user.email,
      title: updated.title,
    };
  });
}

export interface DecisionCommitResult {
  proposalId: string;
  thesisId: string;
  coordinatorId: string;
  decision: "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";
  reason: string | null;
  revision: number;
  quota: number;
  acceptedCount: number;
  studentName: string;
  studentEmail: string;
  studyGroup: string;
  coordinatorName: string;
  thesisTitle: string;
  objectives: string;
  decidedAt: Date;
}

export async function decideProposalAtomic(
  coordinatorUserId: string,
  input: DecideProposalInput,
): Promise<DecisionCommitResult> {
  const reason = assertDecisionReason(input.decision, input.reason);
  const targetState = ProposalState[input.decision];
  const decidedAt = new Date();

  return runInTransaction(async (tx) => {
    const { proposal, coordinator } = await loadProposalForDecision(
      tx,
      input.proposalId,
      coordinatorUserId,
    );

    assertProposalTransition(proposal.state, targetState);

    let acceptedCount = coordinator.acceptedCount;

    if (targetState === ProposalState.APPROVED) {
      acceptedCount = await applyApproval(tx, proposal, coordinator, decidedAt);
    }

    await recordProposalDecision(tx, proposal, targetState, {
      coordinatorUserId,
      decision: input.decision,
      reason,
      decidedAt,
    });

    return buildDecisionResult({
      proposal,
      coordinator,
      decision: input.decision,
      reason,
      acceptedCount,
      decidedAt,
    });
  });
}
