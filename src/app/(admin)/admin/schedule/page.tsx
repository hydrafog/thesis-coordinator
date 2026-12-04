import React from "react";
import { DossierState } from "@prisma/client";
import { Panel } from "@/core/ui/panel";
import { committeeRepository } from "@/features/defense/data/committee-repository";
import { dossierRepository } from "@/features/defense/data/dossier-repository";
import { slotRepository } from "@/features/defense/data/slot-repository";
import {
  ScheduleBoard,
  type ScheduleSlotView,
} from "@/features/defense/presentation/schedule-board";
import { SlotScheduleControls } from "./schedule-controls";

export const dynamic = "force-dynamic";

export default async function AdminSchedulePage() {
  const [slots, committees, verifiedDossiers] = await Promise.all([
    slotRepository.findAll(),
    committeeRepository.findAll(),
    dossierRepository.findAll(DossierState.VERIFIED),
  ]);

  const slotDtos: ScheduleSlotView[] = slots.map((s) => ({
    id: s.id,
    date: s.date.toISOString(),
    startTime: s.startTime,
    endTime: s.endTime,
    durationMinutes: s.durationMinutes,
    room: s.room,
    status: s.status,
    order: s.order,
    studentName: s.thesis?.student.user.name ?? "Unassigned",
    thesisTitle: s.thesis?.title,
    committeeName: s.committee?.name,
    supervisorUserId: s.thesis?.coordinator?.user?.id ?? null,
    committeeMemberUserIds: s.committee
      ? s.committee.members.map((m) => m.userId)
      : [],
  }));

  const verifiedTheses = verifiedDossiers.map((d) => ({
    id: d.thesisId,
    title: d.thesis.title,
    studentName: d.thesis.student.user.name ?? "Student",
  }));

  const committeeSummaries = committees.map((committee) => {
    const committeeSlots = slots.filter((s) => s.committeeId === committee.id);
    return {
      id: committee.id,
      name: committee.name,
      room: committeeSlots[0]?.room ?? null,
      count: committeeSlots.length,
    };
  });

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
        <Panel id="schedule-committees" title="Committees">
          {committeeSummaries.length > 0 ? (
            <div className="kv">
              {committeeSummaries.map((item) => (
                <div key={item.id} className="kv__row">
                  <span className="kv__value">{item.name}</span>
                  <span className="kv__key">
                    {item.room ? `Room ${item.room}, ` : ""}
                    {item.count} {item.count === 1 ? "slot" : "slots"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-block">No committees assigned.</p>
          )}
        </Panel>

        <Panel id="schedule-format" title="Session format">
          <div className="kv">
            <div className="kv__row">
              <span className="kv__key">Presentation</span>
              <span className="kv__value">20 min</span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Published slots</span>
              <span className="kv__value num">{slotDtos.length}</span>
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
