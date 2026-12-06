import React from "react";
import { DossierState } from "@prisma/client";
import { Metric } from "@/core/ui/metric";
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
import { AdminScheduleTriggers } from "./_page/rail";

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
    <main className="stack" id="main">
      <AdminScheduleTriggers
        committeeSummaries={committeeSummaries}
        slotCount={slotDtos.length}
      />

      <section className="card">
        <div className="metrics">
          <Metric
            label="Scheduled slots"
            value={slotDtos.length}
            unit="20 min each"
          />
          <Metric label="Committees" value={committees.length} />
          <Metric label="Ready to schedule" value={verifiedTheses.length} />
        </div>
      </section>

      <section className="card">
        <div className="section__head">
          <h2 className="section__label">Defense schedule</h2>
          <SlotScheduleControls
            committees={committees.map((c) => ({ id: c.id, name: c.name }))}
            verifiedTheses={verifiedTheses}
          />
        </div>

        <ScheduleBoard slots={slotDtos} isAdmin={true} />
      </section>
    </main>
  );
}
