"use client";

import type { DossierState } from "../../domain/defense-file";
import { ADMIN_TABS } from "./constants";
import type { DossierView } from "./types";

export function AdminTabs({
  dossiers,
  activeTab,
  onSelect,
}: {
  dossiers: DossierView[];
  activeTab: DossierState;
  onSelect: (state: DossierState) => void;
}) {
  return (
    <div className="tabs" role="group" aria-label="Filter dossiers by status">
      {ADMIN_TABS.map((tab) => {
        const count = dossiers.filter((d) => d.state === tab.state).length;
        return (
          <button
            key={tab.state}
            type="button"
            className="tab"
            aria-pressed={activeTab === tab.state}
            onClick={() => onSelect(tab.state)}
          >
            {tab.label} ({count})
          </button>
        );
      })}
    </div>
  );
}
