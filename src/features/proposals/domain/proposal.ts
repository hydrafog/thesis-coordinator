import { ProposalState } from "@prisma/client";
import { z } from "zod";
import { idSchema } from "@/lib/validation/schemas";

export const submitProposalSchema = z.object({
  coordinatorId: idSchema,
  title: z
    .string()
    .trim()
    .min(5, "Proposal title must be at least 5 characters.")
    .max(180, "Proposal title must be 180 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(20, "Abstract / description must be at least 20 characters.")
    .max(2000, "Abstract / description must be 2000 characters or fewer."),
  objectives: z
    .string()
    .trim()
    .min(10, "Objectives must be at least 10 characters.")
    .max(1500, "Objectives must be 1500 characters or fewer."),
  technologies: z
    .string()
    .trim()
    .min(2, "List keywords or technologies (at least 2 characters).")
    .max(500, "Keywords / technologies must be 500 characters or fewer."),
});

export const reviseProposalSchema = z.object({
  proposalId: idSchema,
  title: submitProposalSchema.shape.title,
  description: submitProposalSchema.shape.description,
  objectives: submitProposalSchema.shape.objectives,
  technologies: submitProposalSchema.shape.technologies,
});

export const decideProposalSchema = z.object({
  proposalId: idSchema,
  decision: z.enum(["APPROVED", "REJECTED", "CHANGES_REQUESTED"]),
  reason: z.string().trim().max(1000).optional(),
});

export type SubmitProposalInput = z.output<typeof submitProposalSchema>;
export type ReviseProposalInput = z.output<typeof reviseProposalSchema>;
export type DecideProposalInput = z.output<typeof decideProposalSchema>;

export interface ProposalDecisionSummary {
  actorId: string;
  decidedAt: string;
  reason: string | null;
  revision: number;
  result: string;
}

export interface ProposalView {
  id: string;
  thesisId: string;
  title: string;
  description: string;
  objectives: string;
  technologies: string;
  state: ProposalState;
  revision: number;
  updatedAt: string;
  createdAt: string;
  studentId: string;
  studentUserId: string;
  studentName: string;
  studentEmail: string;
  studyGroup: string;
  coordinatorId: string | null;
  coordinatorUserId: string | null;
  coordinatorName: string;
  coordinatorResearchAreas: string;
  lastDecision: ProposalDecisionSummary | null;
  milestoneTotal: number;
  milestoneCompleted: number;
}
