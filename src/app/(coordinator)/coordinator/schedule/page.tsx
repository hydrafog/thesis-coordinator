import React from "react";
import { getSessionUser } from "@/core/auth/session";
import { Panel } from "@/core/ui/panel";
import { slotRepository } from "@/features/defense/data/slot-repository";
import {
  ScheduleBoard,
  type ScheduleSlotView,
} from "@/features/defense/presentation/schedule-board";

export const dynamic = "force-dynamic";

export default async function CoordinatorSchedulePage() {
  const [user, slots] = await Promise.all([
    getSessionUser(),
    slotRepository.findAll(),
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

  const committeeSummaries = Array.from(
    slots
      .reduce((acc, slot) => {
        const name = slot.committee?.name;
        if (!name) {
          return acc;
        }
        const existing = acc.get(name);
        if (existing) {
          existing.count += 1;
        } else {
          acc.set(name, { name, room: slot.room, count: 1 });
        }
        return acc;
      }, new Map<string, { name: string; room: string; count: number }>())
      .values(),
  );

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Defense schedule</h2>
            <span className="section__count">
              {slotDtos.length} {slotDtos.length === 1 ? "session" : "sessions"}
            </span>
          </div>

          <ScheduleBoard
            slots={slotDtos}
            isAdmin={false}
            currentUserId={user?.id}
          />
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="schedule-committees" title="Committees">
          {committeeSummaries.length > 0 ? (
            <div className="kv">
              {committeeSummaries.map((item) => (
                <div key={item.name} className="kv__row">
                  <span className="kv__value">{item.name}</span>
                  <span className="kv__key">
                    Room {item.room}, {item.count}{" "}
                    {item.count === 1 ? "slot" : "slots"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-block">
              Not assigned. Committees are assigned by the administrator.
            </p>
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
