"use client";

import { EmptyState } from "@/core/ui/empty-state";
import { DossierCard } from "./dossier-card";
import type { DossierView } from "./types";
import type { DossierChecklistState } from "./use-dossier-checklist";

export function EmptyDossiers({ isAdmin }: { isAdmin: boolean }) {
  return (
    <EmptyState
      title={isAdmin ? "No dossiers submitted." : "No files uploaded."}
      text={
        isAdmin
          ? "Student dossiers appear here after upload."
          : "Upload the final thesis and supporting files."
      }
    />
  );
}

export function DossierList({
  dossiers,
  checklist,
  isAdmin,
}: {
  dossiers: DossierView[];
  checklist: DossierChecklistState;
  isAdmin: boolean;
}) {
  if (dossiers.length === 0) {
    return (
      <EmptyState
        title="No dossiers in this status"
        text="Switch tabs to inspect dossiers in other stages of verification."
      />
    );
  }
  return (
    <>
      {dossiers.map((dossier) => (
        <DossierCard
          key={dossier.id}
          dossier={dossier}
          checklist={checklist}
          isAdmin={isAdmin}
        />
      ))}
    </>
  );
}
