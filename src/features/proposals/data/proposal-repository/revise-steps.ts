import { ProposalState } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { DomainError } from "@/core/errors/domain-error";
import { assertProposalTransition } from "../../domain/proposal-state";
import type { ReviseProposalInput } from "../../domain/proposal";

const revisableProposalInclude = {
  thesis: {
    include: {
      student: {
        include: { user: { select: { name: true, email: true } } },
      },
      coordinator: {
        include: { user: { select: { name: true, email: true } } },
      },
    },
  },
} satisfies Prisma.ProposalInclude;

export type RevisableProposal = Prisma.ProposalGetPayload<{
  include: typeof revisableProposalInclude;
}>;

export async function loadRevisableProposal(
  tx: Prisma.TransactionClient,
  studentUserId: string,
  proposalId: string,
): Promise<RevisableProposal> {
  const existing = await tx.proposal.findUnique({
    where: { id: proposalId },
    include: revisableProposalInclude,
  });

  if (!existing) {
    throw new DomainError("not_found", "Proposal not found.");
  }
  if (existing.thesis.student.userId !== studentUserId) {
    throw new DomainError("forbidden", "You cannot revise this proposal.");
  }
  assertProposalTransition(existing.state, ProposalState.SUBMITTED);
  return existing;
}

export async function applyProposalRevision(
  tx: Prisma.TransactionClient,
  studentUserId: string,
  existing: RevisableProposal,
  input: ReviseProposalInput,
) {
  const nextRevision = existing.revision + 1;

  await tx.thesis.update({
    where: { id: existing.thesisId },
    data: {
      title: input.title,
      description: input.description,
    },
  });

  const updated = await tx.proposal.update({
    where: { id: existing.id },
    data: {
      title: input.title,
      description: input.description,
      objectives: input.objectives,
      technologies: input.technologies,
      state: ProposalState.SUBMITTED,
      revision: nextRevision,
    },
  });

  await tx.auditEvent.create({
    data: {
      actorId: studentUserId,
      action: "proposal.revised",
      targetType: "Proposal",
      targetId: updated.id,
      metadata: {
        thesisId: existing.thesisId,
        revision: nextRevision,
      },
    },
  });

  return updated;
}
