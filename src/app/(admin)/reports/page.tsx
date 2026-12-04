import React from "react";
import { redirect } from "next/navigation";
import { DossierState, SlotStatus, ThesisStatus } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { prisma } from "@/core/db/prisma";
import { Metric } from "@/core/ui/metric";
import {
  ReportsViewer,
  type AuditEventView,
} from "@/features/reports/reports-viewer";

export const dynamic = "force-dynamic";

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

export default async function AdminReportsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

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

  const auditViews: AuditEventView[] = auditEvents.map((event) => ({
    id: event.id,
    action: event.action,
    targetType: event.targetType,
    targetId: event.targetId,
    actorName: event.actor.name ?? event.actor.email,
    actorEmail: event.actor.email,
    metadataSummary: summarizeMetadata(event.metadata),
    createdAt: event.createdAt.toISOString(),
  }));

  return (
    <div className="stack">
      <div className="metrics">
        <Metric label="Proposed" value={proposedCount} />
        <Metric label="In progress" value={inProgressCount} />
        <Metric label="Submitted" value={submittedCount} />
        <Metric label="Verified dossiers" value={verifiedDossiersCount} />
        <Metric label="Scheduled slots" value={scheduledSlotsCount} />
        <Metric label="Defended" value={defendedCount} />
      </div>

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Institutional exports</h2>
          <span className="section__count">
            Grouped by committee &amp; date
          </span>
        </div>

        <div className="records">
          <div className="record">
            <div className="record__main">
              <span className="person__name">Defense Schedule</span>
              <span className="person__sub">
                All scheduled defense slots with committee, room, candidate, and
                supervisor details.
              </span>
            </div>
            <div className="record__end">
              <a
                href="/api/reports/schedule?format=csv"
                className="btn btn--outline btn--sm"
              >
                Download CSV
              </a>
              <a
                href="/api/reports/schedule?format=pdf"
                className="btn btn--primary btn--sm"
              >
                Download PDF
              </a>
            </div>
          </div>

          <div className="record">
            <div className="record__main">
              <span className="person__name">Final Grades Sheet</span>
              <span className="person__sub">
                Candidate defense results, grading session states, and minutes
                finalization status.
              </span>
            </div>
            <div className="record__end">
              <a
                href="/api/reports/grades?format=csv"
                className="btn btn--outline btn--sm"
              >
                Download CSV
              </a>
              <a
                href="/api/reports/grades?format=pdf"
                className="btn btn--primary btn--sm"
              >
                Download PDF
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Audit trail</h2>
          <span className="section__count">
            Latest {auditViews.length} recorded events
          </span>
        </div>
        <ReportsViewer events={auditViews} />
      </section>
    </div>
  );
}
