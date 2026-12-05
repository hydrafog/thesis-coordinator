import { ProposalState, ThesisStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { runInTransaction } from "@/core/db/transaction";
import { DomainError } from "@/core/errors/domain-error";
import {
  assertDecisionReason,
  assertProposalTransition,
} from "../domain/proposal-state";
import { assertHasOpenCapacity } from "../domain/quota";
import type {
  DecideProposalInput,
  ProposalDecisionSummary,
  ProposalView,
  ReviseProposalInput,
  SubmitProposalInput,
} from "../domain/proposal";

function parseDecisionAudit(
  actorId: string,
  createdAt: Date,
  metadata: unknown,
): ProposalDecisionSummary | null {
  if (!metadata || typeof metadata !== "object") {
    return null;
  }
  const record = metadata as Record<string, unknown>;
  const result = typeof record["result"] === "string" ? record["result"] : "";
  if (!result) {
    return null;
  }
  return {
    actorId,
    decidedAt:
      typeof record["decidedAt"] === "string"
        ? record["decidedAt"]
        : createdAt.toISOString(),
    reason: typeof record["reason"] === "string" ? record["reason"] : null,
    revision: typeof record["revision"] === "number" ? record["revision"] : 1,
    result,
  };
}

async function loadDecisionMap(
  proposalIds: string[],
): Promise<Map<string, ProposalDecisionSummary>> {
  const map = new Map<string, ProposalDecisionSummary>();
  if (proposalIds.length === 0) {
    return map;
  }
  const events = await prisma.auditEvent.findMany({
    where: {
      targetType: "Proposal",
      targetId: { in: proposalIds },
      action: "proposal.decided",
    },
    orderBy: { createdAt: "desc" },
  });
  for (const event of events) {
    if (!map.has(event.targetId)) {
      const parsed = parseDecisionAudit(
        event.actorId,
        event.createdAt,
        event.metadata,
      );
      if (parsed) {
        map.set(event.targetId, parsed);
      }
    }
  }
  return map;
}

export async function listStudentProposals(
  userId: string,
): Promise<ProposalView[]> {
  const proposals = await prisma.proposal.findMany({
    where: {
      thesis: { student: { userId } },
    },
    include: {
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
          milestones: { select: { state: true } },
        },
      },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  const decisionMap = await loadDecisionMap(proposals.map((p) => p.id));

  return proposals.map((proposal) => ({
    id: proposal.id,
    thesisId: proposal.thesisId,
    title: proposal.title,
    description: proposal.description ?? "",
    objectives: proposal.objectives ?? "",
    technologies: proposal.technologies ?? "",
    state: proposal.state,
    revision: proposal.revision,
    createdAt: proposal.createdAt.toISOString(),
    updatedAt: proposal.updatedAt.toISOString(),
    studentId: proposal.thesis.studentId,
    studentUserId: proposal.thesis.student.userId,
    studentName:
      proposal.thesis.student.user.name ?? proposal.thesis.student.user.email,
    studentEmail: proposal.thesis.student.user.email,
    studyGroup: proposal.thesis.student.studyGroup,
    coordinatorId: proposal.thesis.coordinatorId,
    coordinatorUserId: proposal.thesis.coordinator?.userId ?? null,
    coordinatorName:
      proposal.thesis.coordinator?.user.name ??
      proposal.thesis.coordinator?.user.email ??
      "Unassigned",
    coordinatorResearchAreas: proposal.thesis.coordinator?.researchAreas ?? "",
    lastDecision: decisionMap.get(proposal.id) ?? null,
    milestoneTotal: proposal.thesis.milestones.length,
    milestoneCompleted: proposal.thesis.milestones.filter(
      (m) => m.state === "COMPLETED",
    ).length,
  }));
}

export async function listCoordinatorProposals(
  userId: string,
): Promise<ProposalView[]> {
  const proposals = await prisma.proposal.findMany({
    where: {
      thesis: { coordinator: { userId } },
    },
    include: {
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
          milestones: { select: { state: true } },
        },
      },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  const decisionMap = await loadDecisionMap(proposals.map((p) => p.id));

  return proposals.map((proposal) => ({
    id: proposal.id,
    thesisId: proposal.thesisId,
    title: proposal.title,
    description: proposal.description ?? "",
    objectives: proposal.objectives ?? "",
    technologies: proposal.technologies ?? "",
    state: proposal.state,
    revision: proposal.revision,
    createdAt: proposal.createdAt.toISOString(),
    updatedAt: proposal.updatedAt.toISOString(),
    studentId: proposal.thesis.studentId,
    studentUserId: proposal.thesis.student.userId,
    studentName:
      proposal.thesis.student.user.name ?? proposal.thesis.student.user.email,
    studentEmail: proposal.thesis.student.user.email,
    studyGroup: proposal.thesis.student.studyGroup,
    coordinatorId: proposal.thesis.coordinatorId,
    coordinatorUserId: proposal.thesis.coordinator?.userId ?? null,
    coordinatorName:
      proposal.thesis.coordinator?.user.name ??
      proposal.thesis.coordinator?.user.email ??
      "Coordinator",
    coordinatorResearchAreas: proposal.thesis.coordinator?.researchAreas ?? "",
    lastDecision: decisionMap.get(proposal.id) ?? null,
    milestoneTotal: proposal.thesis.milestones.length,
    milestoneCompleted: proposal.thesis.milestones.filter(
      (m) => m.state === "COMPLETED",
    ).length,
  }));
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

    const activeProposal = await tx.proposal.findFirst({
      where: {
        thesis: { studentId: studentProfile.id },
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

    const coordinator = await tx.coordinatorProfile.findUnique({
      where: { id: input.coordinatorId },
      include: { user: { select: { name: true, email: true } } },
    });
    if (!coordinator) {
      throw new DomainError("not_found", "Selected coordinator was not found.");
    }
    assertHasOpenCapacity(coordinator.quota, coordinator.acceptedCount);

    const thesis = await tx.thesis.create({
      data: {
        studentId: studentProfile.id,
        coordinatorId: coordinator.id,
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
        actorId: studentUserId,
        action: "proposal.submitted",
        targetType: "Proposal",
        targetId: proposal.id,
        metadata: {
          thesisId: thesis.id,
          coordinatorId: coordinator.id,
          revision: 1,
        },
      },
    });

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
    const existing = await tx.proposal.findUnique({
      where: { id: input.proposalId },
      include: {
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
      },
    });

    if (!existing) {
      throw new DomainError("not_found", "Proposal not found.");
    }
    if (existing.thesis.student.userId !== studentUserId) {
      throw new DomainError("forbidden", "You cannot revise this proposal.");
    }
    assertProposalTransition(existing.state, ProposalState.SUBMITTED);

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

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

export async function decideProposalAtomic(
  coordinatorUserId: string,
  input: DecideProposalInput,
): Promise<DecisionCommitResult> {
  const reason = assertDecisionReason(input.decision, input.reason);
  const targetState = ProposalState[input.decision];
  const decidedAt = new Date();

  return runInTransaction(async (tx) => {
    const proposal = await tx.proposal.findUnique({
      where: { id: input.proposalId },
      include: {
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
      },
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

    assertProposalTransition(proposal.state, targetState);

    let acceptedCount = coordinator.acceptedCount;

    if (targetState === ProposalState.APPROVED) {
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
      acceptedCount = coordinator.acceptedCount + 1;

      await tx.thesis.update({
        where: { id: proposal.thesisId },
        data: { status: ThesisStatus.IN_PROGRESS },
      });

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

    await tx.proposal.update({
      where: { id: proposal.id },
      data: { state: targetState },
    });

    const resultLabel =
      input.decision === "APPROVED"
        ? "approved"
        : input.decision === "CHANGES_REQUESTED"
          ? "revision_requested"
          : "rejected";

    await tx.auditEvent.create({
      data: {
        actorId: coordinatorUserId,
        action: "proposal.decided",
        targetType: "Proposal",
        targetId: proposal.id,
        metadata: {
          actorId: coordinatorUserId,
          decidedAt: decidedAt.toISOString(),
          reason,
          revision: proposal.revision,
          result: resultLabel,
        },
      },
    });

    return {
      proposalId: proposal.id,
      thesisId: proposal.thesisId,
      coordinatorId: coordinator.id,
      decision: input.decision,
      reason,
      revision: proposal.revision,
      quota: coordinator.quota,
      acceptedCount,
      studentName:
        proposal.thesis.student.user.name ?? proposal.thesis.student.user.email,
      studentEmail: proposal.thesis.student.user.email,
      studyGroup: proposal.thesis.student.studyGroup,
      coordinatorName: coordinator.user.name ?? coordinator.user.email,
      thesisTitle: proposal.title,
      objectives: proposal.objectives ?? "",
      decidedAt,
    };
  });
}
