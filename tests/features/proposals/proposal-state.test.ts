import { describe, expect, it } from "vitest";
import { ProposalState } from "@prisma/client";
import {
  assertDecisionReason,
  assertProposalTransition,
  canTransitionProposal,
  proposalStateToBadge,
} from "@/features/proposals/domain/proposal-state";
import {
  assertHasOpenCapacity,
  isWithinQuotaRange,
  remainingQuota,
} from "@/features/proposals/domain/quota";

describe("proposal state machine", () => {
  it("allows valid lifecycle transitions and blocks terminal state mutations", () => {
    expect(
      canTransitionProposal(ProposalState.DRAFT, ProposalState.SUBMITTED),
    ).toBe(true);
    expect(
      canTransitionProposal(ProposalState.SUBMITTED, ProposalState.APPROVED),
    ).toBe(true);
    expect(
      canTransitionProposal(
        ProposalState.SUBMITTED,
        ProposalState.CHANGES_REQUESTED,
      ),
    ).toBe(true);
    expect(
      canTransitionProposal(
        ProposalState.CHANGES_REQUESTED,
        ProposalState.SUBMITTED,
      ),
    ).toBe(true);
    expect(
      canTransitionProposal(ProposalState.APPROVED, ProposalState.REJECTED),
    ).toBe(false);
    expect(() =>
      assertProposalTransition(ProposalState.REJECTED, ProposalState.APPROVED),
    ).toThrow();
  });

  it("rejects repeating CHANGES_REQUESTED when edits are already requested", () => {
    expect(
      canTransitionProposal(
        ProposalState.CHANGES_REQUESTED,
        ProposalState.CHANGES_REQUESTED,
      ),
    ).toBe(false);
    expect(() =>
      assertProposalTransition(
        ProposalState.CHANGES_REQUESTED,
        ProposalState.CHANGES_REQUESTED,
      ),
    ).toThrow();
  });

  it("requires a reason for reject and changes-requested decisions", () => {
    expect(assertDecisionReason("APPROVED", "")).toBeNull();
    expect(assertDecisionReason("REJECTED", "Out of scope for lab")).toBe(
      "Out of scope for lab",
    );
    expect(() => assertDecisionReason("REJECTED", " ")).toThrow();
    expect(() => assertDecisionReason("CHANGES_REQUESTED", "no")).toThrow();
  });

  it("maps proposal states to design system badge keys", () => {
    expect(proposalStateToBadge(ProposalState.CHANGES_REQUESTED)).toBe(
      "changes-requested",
    );
    expect(proposalStateToBadge(ProposalState.APPROVED)).toBe("approved");
  });
});

describe("coordinator supervision quota", () => {
  it("enforces 5-7 bounds and open capacity", () => {
    expect(isWithinQuotaRange(5)).toBe(true);
    expect(isWithinQuotaRange(7)).toBe(true);
    expect(isWithinQuotaRange(4)).toBe(false);
    expect(isWithinQuotaRange(8)).toBe(false);

    expect(remainingQuota(6, 4)).toBe(2);
    expect(() => assertHasOpenCapacity(6, 5)).not.toThrow();
    expect(() => assertHasOpenCapacity(6, 6)).toThrow();
  });
});
