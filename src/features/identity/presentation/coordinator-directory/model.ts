import type { ProposalView } from "@/features/proposals/domain/proposal";
import type { CoordinatorDirectoryItem } from "../../domain/user";

export interface CapacityOverride {
  quota: number;
  acceptedCount: number;
  remainingCapacity: number;
}

export function parseCapacityPayload(
  raw: unknown,
  coordinatorId: string,
): CapacityOverride | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const payload = raw as Record<string, unknown>;
  if (
    payload["coordinatorId"] !== coordinatorId ||
    typeof payload["quota"] !== "number" ||
    typeof payload["acceptedCount"] !== "number"
  ) {
    return null;
  }
  const quota = payload["quota"];
  const acceptedCount = payload["acceptedCount"];
  const remaining =
    typeof payload["remainingCapacity"] === "number"
      ? payload["remainingCapacity"]
      : Math.max(0, quota - acceptedCount);
  return {
    quota,
    acceptedCount,
    remainingCapacity: remaining,
  };
}

export function applyOverrides(
  initialCoordinators: CoordinatorDirectoryItem[],
  overrides: Record<string, CapacityOverride>,
): CoordinatorDirectoryItem[] {
  return initialCoordinators.map((item) => {
    const override = overrides[item.id];
    return override ? { ...item, ...override } : item;
  });
}

export function findActiveProposal(
  proposals: ProposalView[],
): ProposalView | null {
  return (
    proposals.find(
      (p) =>
        p.state === "APPROVED" ||
        p.state === "SUBMITTED" ||
        p.state === "CHANGES_REQUESTED",
    ) ?? null
  );
}

export function filterCoordinators(
  coordinators: CoordinatorDirectoryItem[],
  query: string,
  openOnly: boolean,
): CoordinatorDirectoryItem[] {
  const q = query.trim().toLowerCase();
  return coordinators.filter((item) => {
    if (openOnly && item.remainingCapacity <= 0) {
      return false;
    }
    if (!q) {
      return true;
    }
    return (
      item.name.toLowerCase().includes(q) ||
      item.researchAreas.toLowerCase().includes(q)
    );
  });
}
