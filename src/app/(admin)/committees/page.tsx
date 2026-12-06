import React from "react";
import { EmptyState } from "@/core/ui/empty-state";
import { CommitteeControls } from "./committee-controls";
import { loadCommitteesPageData } from "./_page/data";
import { CommitteeSection, CommitteesSummary } from "./_page/sections";

export const dynamic = "force-dynamic";

export default async function CommitteesPage() {
  const { committees, users } = await loadCommitteesPageData();

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Active committees</h2>
            <CommitteeControls users={users} />
          </div>

          {committees.length === 0 ? (
            <EmptyState
              title="No committees configured"
              text="Create an evaluation committee with a president and members to begin scheduling defenses."
            />
          ) : (
            <div className="stack">
              {committees.map((committee) => (
                <CommitteeSection key={committee.id} committee={committee} />
              ))}
            </div>
          )}
        </section>
      </main>

      <aside className="workspace__rail">
        <CommitteesSummary committees={committees} />
      </aside>
    </div>
  );
}
