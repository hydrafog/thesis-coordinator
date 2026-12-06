import React from "react";
import { DossierState } from "@prisma/client";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { Metric } from "@/core/ui/metric";
import type { dossierRepository } from "@/features/defense/data/dossier-repository";
import type { DossierView } from "@/features/defense/presentation/dossier-checklist";

type DossierRow = Awaited<ReturnType<typeof dossierRepository.findAll>>[number];

export function toDossierViews(
  dossiers: DossierRow[],
  userId: string,
): DossierView[] {
  return dossiers.map((d) => ({
    id: d.id,
    thesisId: d.thesisId,
    studentName: d.thesis.student.user.name ?? "Student",
    thesisTitle: d.thesis.title,
    state: d.state,
    feedback: d.feedback,
    lockedSubmissionId: d.thesis.submissions[0]?.id ?? null,
    items: d.items.map((i) => ({
      id: i.id,
      type: i.type,
      name: i.name,
      fileKey: i.fileKey,
      downloadUrl: i.fileKey ? createDownloadUrl(i.fileKey, userId) : null,
      status: i.status,
    })),
  }));
}

export function DossierMetrics({
  dossierViews,
}: {
  dossierViews: DossierView[];
}) {
  const verifiedCount = dossierViews.filter(
    (d) => d.state === DossierState.VERIFIED,
  ).length;
  const pendingCount = dossierViews.filter(
    (d) => d.state === DossierState.SUBMITTED || d.state === DossierState.DRAFT,
  ).length;
  const returnedCount = dossierViews.filter(
    (d) => d.state === DossierState.RETURNED,
  ).length;

  return (
    <section className="card">
      <div className="metrics">
        <Metric label="Total dossiers" value={dossierViews.length} />
        <Metric label="Verified" value={verifiedCount} />
        <Metric label="Awaiting review" value={pendingCount} />
        <Metric label="Returned" value={returnedCount} />
      </div>
    </section>
  );
}
