import React from "react";
import { DossierState } from "@prisma/client";
import { committeeRepository } from "@/features/defense/data/committee-repository";
import { dossierRepository } from "@/features/defense/data/dossier-repository";
import { slotRepository } from "@/features/defense/data/slot-repository";
import { ScheduleBoard } from "@/features/defense/presentation/schedule-board";
import { SlotScheduleControls } from "./schedule-controls";
import {
  toCommitteeSummaries,
  toSlotViews,
  toVerifiedTheses,
} from "./_page/mapping";
import { CommitteesPanel, SessionFormatPanel } from "./_page/rail";

export const dynamic = "force-dynamic";

export default async function AdminSchedulePage() {
  const [slots, committees, verifiedDossiers] = await Promise.all([
    slotRepository.findAll(),
    committeeRepository.findAll(),
    dossierRepository.findAll(DossierState.VERIFIED),
  ]);

  const slotDtos = toSlotViews(slots);
  const verifiedTheses = toVerifiedTheses(verifiedDossiers);
  const committeeSummaries = toCommitteeSummaries(committees, slots);

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Defense schedule</h2>
            <div className="cluster">
              <span className="section__count">
                {slotDtos.length}{" "}
                {slotDtos.length === 1 ? "session" : "sessions"}
              </span>
              <SlotScheduleControls
                committees={committees.map((c) => ({ id: c.id, name: c.name }))}
                verifiedTheses={verifiedTheses}
              />
            </div>
          </div>

          <ScheduleBoard slots={slotDtos} isAdmin={true} />
        </section>
      </main>

      <aside className="workspace__rail">
        <CommitteesPanel committeeSummaries={committeeSummaries} />

        <SessionFormatPanel slotCount={slotDtos.length} />
      </aside>
    </div>
  );
}
