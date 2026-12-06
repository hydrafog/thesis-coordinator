import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { dossierRepository } from "@/features/defense/data/dossier-repository";
import { DossierChecklist } from "@/features/defense/presentation/dossier-checklist";
import { DossierSummaryPanel, toDossierViews } from "./_page/view";

export const dynamic = "force-dynamic";

export default async function AdminDossiersPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const dossiers = await dossierRepository.findAll();

  const dossierViews = toDossierViews(dossiers, user.id);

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
        <DossierSummaryPanel dossierViews={dossierViews} />
      </aside>
    </div>
  );
}
