import React from "react";
import { DossierState } from "@prisma/client";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { Panel } from "@/core/ui/panel";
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

export function DossierSummaryPanel({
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
    <Panel id="dossier-summary" title="Submitted dossiers">
      <div className="kv">
        <div className="kv__row">
          <span className="kv__key">Total</span>
          <span className="kv__value num">{dossierViews.length}</span>
        </div>
        <div className="kv__row">
          <span className="kv__key">Verified</span>
          <span className="kv__value num">{verifiedCount}</span>
        </div>
        <div className="kv__row">
          <span className="kv__key">Submitted / pending</span>
          <span className="kv__value num">{pendingCount}</span>
        </div>
        <div className="kv__row">
          <span className="kv__key">Returned</span>
          <span className="kv__value num">{returnedCount}</span>
        </div>
      </div>
    </Panel>
  );
}
