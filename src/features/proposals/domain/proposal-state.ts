import { ProposalState } from "@prisma/client";
import { DomainError } from "@/core/errors/domain-error";
import type { StatusKey } from "@/core/ui/status-badge";

const ALLOWED_TRANSITIONS: Record<ProposalState, readonly ProposalState[]> = {
  [ProposalState.DRAFT]: [ProposalState.SUBMITTED],
  [ProposalState.SUBMITTED]: [
    ProposalState.APPROVED,
    ProposalState.REJECTED,
    ProposalState.CHANGES_REQUESTED,
  ],
  [ProposalState.CHANGES_REQUESTED]: [
    ProposalState.SUBMITTED,
    ProposalState.APPROVED,
    ProposalState.REJECTED,
  ],
  [ProposalState.APPROVED]: [],
  [ProposalState.REJECTED]: [],
};

export function canTransitionProposal(
  from: ProposalState,
  to: ProposalState,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertProposalTransition(
  from: ProposalState,
  to: ProposalState,
): void {
  if (!canTransitionProposal(from, to)) {
    throw new DomainError(
      "invalid_transition",
      `Cannot transition proposal from ${from} to ${to}.`,
    );
  }
}

export function assertDecisionReason(
  decision: "APPROVED" | "REJECTED" | "CHANGES_REQUESTED",
  reason?: string | null,
): string | null {
  const cleaned = reason?.trim() ?? "";
  if (
    (decision === "REJECTED" || decision === "CHANGES_REQUESTED") &&
    cleaned.length < 3
  ) {
    throw new DomainError(
      "validation_failed",
      "A clear decision reason (at least 3 characters) is required when rejecting or requesting revisions.",
    );
  }
  return cleaned.length > 0 ? cleaned : null;
}

export function proposalStateToBadge(state: ProposalState): StatusKey {
  switch (state) {
    case ProposalState.DRAFT:
      return "draft";
    case ProposalState.SUBMITTED:
      return "submitted";
    case ProposalState.CHANGES_REQUESTED:
      return "changes-requested";
    case ProposalState.APPROVED:
      return "approved";
    case ProposalState.REJECTED:
      return "rejected";
  }
}
