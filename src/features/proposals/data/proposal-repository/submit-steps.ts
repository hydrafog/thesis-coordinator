import { ProposalState, ThesisStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { DomainError } from "@/core/errors/domain-error";
import { assertHasOpenCapacity } from "../../domain/quota";
import type { SubmitProposalInput } from "../../domain/proposal";

export async function requireStudentProfile(
  tx: Prisma.TransactionClient,
  studentUserId: string,
) {
  const studentProfile = await tx.studentProfile.findUnique({
    where: { userId: studentUserId },
    include: { user: { select: { name: true, email: true } } },
  });
  if (!studentProfile) {
    throw new DomainError(
      "validation_failed",
      "Complete the student profile (study group) in Profile & settings before submitting a proposal.",
    );
  }
  return studentProfile;
}

export async function assertNoActiveProposal(
  tx: Prisma.TransactionClient,
  studentProfileId: string,
): Promise<void> {
  const activeProposal = await tx.proposal.findFirst({
    where: {
      thesis: { studentId: studentProfileId },
      state: {
        in: [
          ProposalState.SUBMITTED,
          ProposalState.CHANGES_REQUESTED,
          ProposalState.APPROVED,
        ],
      },
    },
    select: { id: true, state: true },
  });
  if (activeProposal) {
    throw new DomainError(
      "conflict",
      "You already have an active thesis proposal. Revise it or wait for a decision.",
    );
  }
}

export async function requireCoordinatorWithCapacity(
  tx: Prisma.TransactionClient,
  coordinatorId: string,
) {
  const coordinator = await tx.coordinatorProfile.findUnique({
    where: { id: coordinatorId },
    include: { user: { select: { name: true, email: true } } },
  });
  if (!coordinator) {
    throw new DomainError("not_found", "Selected coordinator was not found.");
  }
  assertHasOpenCapacity(coordinator.quota, coordinator.acceptedCount);
  return coordinator;
}

interface SubmissionIds {
  studentUserId: string;
  studentProfileId: string;
  coordinatorId: string;
}

export async function createSubmittedProposal(
  tx: Prisma.TransactionClient,
  ids: SubmissionIds,
  input: SubmitProposalInput,
) {
  const thesis = await tx.thesis.create({
    data: {
      studentId: ids.studentProfileId,
      coordinatorId: ids.coordinatorId,
      title: input.title,
      description: input.description,
      status: ThesisStatus.PROPOSED,
    },
  });

  const proposal = await tx.proposal.create({
    data: {
      thesisId: thesis.id,
      title: input.title,
      description: input.description,
      objectives: input.objectives,
      technologies: input.technologies,
      state: ProposalState.SUBMITTED,
      revision: 1,
    },
  });

  await tx.auditEvent.create({
    data: {
      actorId: ids.studentUserId,
      action: "proposal.submitted",
      targetType: "Proposal",
      targetId: proposal.id,
      metadata: {
        thesisId: thesis.id,
        coordinatorId: ids.coordinatorId,
        revision: 1,
      },
    },
  });

  return { thesis, proposal };
}
