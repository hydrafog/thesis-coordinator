import type { Prisma } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import type {
  ProposalDecisionSummary,
  ProposalView,
} from "../../domain/proposal";
import { loadDecisionMap } from "./decision-audit";

const proposalViewInclude = {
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
} satisfies Prisma.ProposalInclude;

type ProposalViewRow = Prisma.ProposalGetPayload<{
  include: typeof proposalViewInclude;
}>;

function toProposalView(
  proposal: ProposalViewRow,
  decisionMap: Map<string, ProposalDecisionSummary>,
  fallbackCoordinatorName: string,
): ProposalView {
  return {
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
      fallbackCoordinatorName,
    coordinatorResearchAreas: proposal.thesis.coordinator?.researchAreas ?? "",
    lastDecision: decisionMap.get(proposal.id) ?? null,
    milestoneTotal: proposal.thesis.milestones.length,
    milestoneCompleted: proposal.thesis.milestones.filter(
      (m) => m.state === "COMPLETED",
    ).length,
  };
}

export async function loadProposalViews(
  where: Prisma.ProposalWhereInput,
  fallbackCoordinatorName: string,
): Promise<ProposalView[]> {
  const proposals = await prisma.proposal.findMany({
    where,
    include: proposalViewInclude,
    orderBy: [{ updatedAt: "desc" }],
  });

  const decisionMap = await loadDecisionMap(proposals.map((p) => p.id));

  return proposals.map((proposal) =>
    toProposalView(proposal, decisionMap, fallbackCoordinatorName),
  );
}
