import type { ProposalView } from "@/features/proposals/domain/proposal";

export type RosterFilter = "needs-action" | "current" | "archive";

function matchesFilter(proposal: ProposalView, filter: RosterFilter): boolean {
  if (filter === "needs-action") {
    return (
      proposal.state === "SUBMITTED" || proposal.state === "CHANGES_REQUESTED"
    );
  }
  return filter === "current"
    ? proposal.state === "APPROVED"
    : proposal.state === "REJECTED";
}

export function countByFilter(proposals: ProposalView[]) {
  return {
    "needs-action": proposals.filter((p) => matchesFilter(p, "needs-action"))
      .length,
    current: proposals.filter((p) => matchesFilter(p, "current")).length,
    archive: proposals.filter((p) => matchesFilter(p, "archive")).length,
  };
}

export function filterProposals(
  proposals: ProposalView[],
  filter: RosterFilter,
  query: string,
): ProposalView[] {
  const q = query.trim().toLowerCase();
  return proposals.filter((p) => {
    if (!matchesFilter(p, filter)) return false;
    if (!q) return true;
    return (
      p.studentName.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.studyGroup.toLowerCase().includes(q)
    );
  });
}
