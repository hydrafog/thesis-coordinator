export type DecisionType = "APPROVED" | "CHANGES_REQUESTED" | "REJECTED";

export interface DecisionMeta {
  title: string;
  submitLabel: string;
  requireReason: boolean;
}

export const DECISION_META: Record<DecisionType, DecisionMeta> = {
  APPROVED: {
    title: "Approve thesis proposal",
    submitLabel: "Confirm approval",
    requireReason: false,
  },
  CHANGES_REQUESTED: {
    title: "Request proposal revisions",
    submitLabel: "Send revision request",
    requireReason: true,
  },
  REJECTED: {
    title: "Reject thesis proposal",
    submitLabel: "Confirm rejection",
    requireReason: true,
  },
};
