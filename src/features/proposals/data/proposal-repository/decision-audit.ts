import { prisma } from "@/core/db/prisma";
import type { ProposalDecisionSummary } from "../../domain/proposal";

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

export async function loadDecisionMap(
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
