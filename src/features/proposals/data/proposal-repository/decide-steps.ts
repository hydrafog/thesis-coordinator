import { ThesisStatus } from "@prisma/client";
import type { Prisma, ProposalState } from "@prisma/client";
import { DomainError } from "@/core/errors/domain-error";

const decidableProposalInclude = {
  thesis: {
    include: {
      student: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      coordinator: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      milestones: { select: { id: true } },
    },
  },
} satisfies Prisma.ProposalInclude;

export type DecidableProposal = Prisma.ProposalGetPayload<{
  include: typeof decidableProposalInclude;
}>;

export type DecisionCoordinator = NonNullable<
  DecidableProposal["thesis"]["coordinator"]
>;

type Decision = "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

export async function loadProposalForDecision(
  tx: Prisma.TransactionClient,
  proposalId: string,
  coordinatorUserId: string,
): Promise<{
  proposal: DecidableProposal;
  coordinator: DecisionCoordinator;
}> {
  const proposal = await tx.proposal.findUnique({
    where: { id: proposalId },
    include: decidableProposalInclude,
  });

  if (!proposal) {
    throw new DomainError("not_found", "Proposal not found.");
  }
  const coordinator = proposal.thesis.coordinator;
  if (!coordinator || coordinator.userId !== coordinatorUserId) {
    throw new DomainError(
      "forbidden",
      "Only the assigned coordinator can decide on this proposal.",
    );
  }
  return { proposal, coordinator };
}

async function ensureConversation(
  tx: Prisma.TransactionClient,
  proposal: DecidableProposal,
  coordinator: DecisionCoordinator,
): Promise<void> {
  const existingConversation = await tx.conversation.findUnique({
    where: { thesisId: proposal.thesisId },
    select: { id: true },
  });
  if (!existingConversation) {
    await tx.conversation.create({
      data: {
        thesisId: proposal.thesisId,
        participants: {
          create: [
            { userId: proposal.thesis.student.userId },
            { userId: coordinator.userId },
          ],
        },
      },
    });
  }
}

async function ensureInitialMilestones(
  tx: Prisma.TransactionClient,
  proposal: DecidableProposal,
  decidedAt: Date,
): Promise<void> {
  if (proposal.thesis.milestones.length === 0) {
    await tx.milestone.createMany({
      data: [
        {
          thesisId: proposal.thesisId,
          proposalId: proposal.id,
          title: "Chapter 1 & Literature Review Draft",
          description: "Initial architecture and state-of-the-art review.",
          dueAt: addDays(decidedAt, 21),
        },
        {
          thesisId: proposal.thesisId,
          proposalId: proposal.id,
          title: "Implementation & Evaluation Draft",
          description: "Working prototype and experimental evaluation.",
          dueAt: addDays(decidedAt, 45),
        },
        {
          thesisId: proposal.thesisId,
          proposalId: proposal.id,
          title: "Final Thesis Submission",
          description:
            "Complete thesis PDF ready for similarity check and supervisor report.",
          dueAt: addDays(decidedAt, 65),
        },
      ],
    });
  }
}

export async function applyApproval(
  tx: Prisma.TransactionClient,
  proposal: DecidableProposal,
  coordinator: DecisionCoordinator,
  decidedAt: Date,
): Promise<number> {
  const affected = await tx.$executeRaw`
        UPDATE "CoordinatorProfile"
        SET "acceptedCount" = "acceptedCount" + 1, "updatedAt" = NOW()
        WHERE "id" = ${coordinator.id} AND "acceptedCount" < "quota"
      `;
  if (affected === 0) {
    throw new DomainError(
      "conflict",
      "Supervision quota exceeded. Increase quota or free a slot before approving.",
    );
  }
  const acceptedCount = coordinator.acceptedCount + 1;

  await tx.thesis.update({
    where: { id: proposal.thesisId },
    data: { status: ThesisStatus.IN_PROGRESS },
  });

  await ensureConversation(tx, proposal, coordinator);
  await ensureInitialMilestones(tx, proposal, decidedAt);
  return acceptedCount;
}

function decisionResultLabel(decision: Decision): string {
  return decision === "APPROVED"
    ? "approved"
    : decision === "CHANGES_REQUESTED"
      ? "revision_requested"
      : "rejected";
}

interface DecisionRecord {
  coordinatorUserId: string;
  decision: Decision;
  reason: string | null;
  decidedAt: Date;
}

export async function recordProposalDecision(
  tx: Prisma.TransactionClient,
  proposal: DecidableProposal,
  targetState: ProposalState,
  record: DecisionRecord,
): Promise<void> {
  await tx.proposal.update({
    where: { id: proposal.id },
    data: { state: targetState },
  });

  const resultLabel = decisionResultLabel(record.decision);

  await tx.auditEvent.create({
    data: {
      actorId: record.coordinatorUserId,
      action: "proposal.decided",
      targetType: "Proposal",
      targetId: proposal.id,
      metadata: {
        actorId: record.coordinatorUserId,
        decidedAt: record.decidedAt.toISOString(),
        reason: record.reason,
        revision: proposal.revision,
        result: resultLabel,
      },
    },
  });
}

interface DecisionResultSource {
  proposal: DecidableProposal;
  coordinator: DecisionCoordinator;
  decision: Decision;
  reason: string | null;
  acceptedCount: number;
  decidedAt: Date;
}

export function buildDecisionResult(source: DecisionResultSource) {
  const { proposal, coordinator } = source;
  return {
    proposalId: proposal.id,
    thesisId: proposal.thesisId,
    coordinatorId: coordinator.id,
    decision: source.decision,
    reason: source.reason,
    revision: proposal.revision,
    quota: coordinator.quota,
    acceptedCount: source.acceptedCount,
    studentName:
      proposal.thesis.student.user.name ?? proposal.thesis.student.user.email,
    studentEmail: proposal.thesis.student.user.email,
    studyGroup: proposal.thesis.student.studyGroup,
    coordinatorName: coordinator.user.name ?? coordinator.user.email,
    thesisTitle: proposal.title,
    objectives: proposal.objectives ?? "",
    decidedAt: source.decidedAt,
  };
}
