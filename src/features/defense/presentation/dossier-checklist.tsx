"use client";

import { AdminTabs } from "./dossier-checklist/tabs";
import { DossierList, EmptyDossiers } from "./dossier-checklist/dossier-list";
import {
  ReturnDossierDialog,
  UnlockSubmissionDialog,
} from "./dossier-checklist/dialogs";
import type { DossierView } from "./dossier-checklist/types";
import { useDossierChecklist } from "./dossier-checklist/use-dossier-checklist";

export type { DossierView } from "./dossier-checklist/types";

interface DossierChecklistProps {
  dossiers: DossierView[];
  isAdmin?: boolean;
}

export function DossierChecklist({
  dossiers,
  isAdmin = false,
}: DossierChecklistProps) {
  const checklist = useDossierChecklist(isAdmin);

  if (dossiers.length === 0) {
    return <EmptyDossiers isAdmin={isAdmin} />;
  }

  const visibleDossiers = isAdmin
    ? dossiers.filter((d) => d.state === checklist.activeTab)
    : dossiers;

  return (
    <div className="stack">
      {isAdmin && (
        <AdminTabs
          dossiers={dossiers}
          activeTab={checklist.activeTab}
          onSelect={checklist.setActiveTab}
        />
      )}

      {checklist.error && (
        <div role="alert" className="feedback feedback--error">
          {checklist.error}
        </div>
      )}

      <DossierList
        dossiers={visibleDossiers}
        checklist={checklist}
        isAdmin={isAdmin}
      />

      <ReturnDossierDialog checklist={checklist} />
      <UnlockSubmissionDialog checklist={checklist} />
    </div>
  );
}
