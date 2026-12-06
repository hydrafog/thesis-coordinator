import { DossierState, SlotStatus, ThesisStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import type { AuditEventView } from "@/features/reports/reports-viewer";

function summarizeMetadata(metadata: unknown): string {
  if (!metadata || typeof metadata !== "object") {
    return "";
  }
  const entries = Object.entries(metadata as Record<string, unknown>);
  if (entries.length === 0) {
    return "";
  }
  return entries
    .slice(0, 4)
    .map(([key, value]) => {
      const rendered =
        typeof value === "string" || typeof value === "number"
          ? String(value)
          : JSON.stringify(value);
      return `${key}: ${rendered}`;
    })
    .join(" · ");
}

export async function loadReportsData() {
  const [
    proposedCount,
    inProgressCount,
    submittedCount,
    verifiedDossiersCount,
    scheduledSlotsCount,
    defendedCount,
    auditEvents,
  ] = await Promise.all([
    prisma.thesis.count({ where: { status: ThesisStatus.PROPOSED } }),
    prisma.thesis.count({ where: { status: ThesisStatus.IN_PROGRESS } }),
    prisma.thesis.count({ where: { status: ThesisStatus.SUBMITTED } }),
    prisma.defenseFile.count({ where: { state: DossierState.VERIFIED } }),
    prisma.defenseSlot.count({ where: { status: SlotStatus.SCHEDULED } }),
    prisma.thesis.count({ where: { status: ThesisStatus.DEFENDED } }),
    prisma.auditEvent.findMany({
      take: 250,
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: { name: true, email: true },
        },
      },
    }),
  ]);

  return {
    proposedCount,
    inProgressCount,
    submittedCount,
    verifiedDossiersCount,
    scheduledSlotsCount,
    defendedCount,
    auditEvents,
  };
}

type AuditEventRow = Awaited<
  ReturnType<typeof loadReportsData>
>["auditEvents"][number];

export function toAuditViews(auditEvents: AuditEventRow[]): AuditEventView[] {
  return auditEvents.map((event) => ({
    id: event.id,
    action: event.action,
    targetType: event.targetType,
    targetId: event.targetId,
    actorName: event.actor.name ?? event.actor.email,
    actorEmail: event.actor.email,
    metadataSummary: summarizeMetadata(event.metadata),
    createdAt: event.createdAt.toISOString(),
  }));
}
