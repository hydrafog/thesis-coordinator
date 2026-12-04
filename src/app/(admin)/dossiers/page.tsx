import React from "react";
import { redirect } from "next/navigation";
import { DossierState } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { Panel } from "@/core/ui/panel";
import { dossierRepository } from "@/features/defense/data/dossier-repository";
import {
  DossierChecklist,
  type DossierView,
} from "@/features/defense/presentation/dossier-checklist";

export const dynamic = "force-dynamic";

export default async function AdminDossiersPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const dossiers = await dossierRepository.findAll();

  const dossierViews: DossierView[] = dossiers.map((d) => ({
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
      downloadUrl: i.fileKey ? createDownloadUrl(i.fileKey, user.id) : null,
      status: i.status,
    })),
  }));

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
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Defense dossiers</h2>
            <span className="section__count">
              {dossierViews.length}{" "}
              {dossierViews.length === 1 ? "dossier" : "dossiers"}
            </span>
          </div>
          <DossierChecklist dossiers={dossierViews} isAdmin={true} />
        </section>
      </main>

      <aside className="workspace__rail">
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
      </aside>
    </div>
  );
}
