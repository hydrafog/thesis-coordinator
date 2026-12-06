"use client";

import { Button } from "@/core/ui/button";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { StatusBadge } from "@/core/ui/status-badge";
import { formatAgendaDate, slotStatusBadge } from "./helpers";
import type { ScheduleSlotView } from "./types";
import type { ScheduleBoardState } from "./use-schedule-board";

interface AgendaEntryProps {
  slot: ScheduleSlotView;
  dateStr: string;
  idx: number;
  daySlots: ScheduleSlotView[];
  board: ScheduleBoardState;
  isAdmin: boolean;
}

function AgendaAdminControls({
  slot,
  idx,
  daySlots,
  board,
}: Omit<AgendaEntryProps, "dateStr" | "isAdmin">) {
  const { busySlotId, handleMove, setSlotToDelete } = board;
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        iconOnly
        icon={<Icon name="arrow-up-line" small />}
        disabled={idx === 0 || busySlotId !== null}
        onClick={() => handleMove(daySlots, idx, "up")}
        label="Move slot up"
      />
      <Button
        size="sm"
        variant="ghost"
        iconOnly
        icon={<Icon name="arrow-down-line" small />}
        disabled={idx === daySlots.length - 1 || busySlotId !== null}
        onClick={() => handleMove(daySlots, idx, "down")}
        label="Move slot down"
      />
      <Button
        size="sm"
        variant="ghost"
        iconOnly
        icon={<Icon name="close-line" small />}
        data-decision="rejected"
        disabled={busySlotId !== null}
        onClick={() => setSlotToDelete(slot)}
        label="Delete slot"
      />
    </>
  );
}

function AgendaEntry({
  slot,
  dateStr,
  idx,
  daySlots,
  board,
  isAdmin,
}: AgendaEntryProps) {
  const badge = slotStatusBadge(slot.status);
  return (
    <div className="agenda__entry">
      <time className="agenda__time" dateTime={`${dateStr}T${slot.startTime}`}>
        {slot.startTime}
      </time>

      <div className="agenda__info">
        <span className="person__name">
          {slot.studentName || "Unassigned slot"}
        </span>
        {slot.thesisTitle && (
          <span className="person__sub">{slot.thesisTitle}</span>
        )}
        <span className="person__sub">
          {slot.committeeName || "Not assigned."}, Room {slot.room}
        </span>
      </div>

      <div className="record__end">
        <span className="agenda__duration">{slot.durationMinutes} min</span>
        <StatusBadge status={badge.status} label={badge.label} />
        {isAdmin && (
          <AgendaAdminControls
            slot={slot}
            idx={idx}
            daySlots={daySlots}
            board={board}
          />
        )}
      </div>
    </div>
  );
}

function AgendaDay({
  dateStr,
  board,
  isAdmin,
}: {
  dateStr: string;
  board: ScheduleBoardState;
  isAdmin: boolean;
}) {
  const daySlots = board.filteredSlots.filter(
    (s) => s.date.slice(0, 10) === dateStr,
  );
  return (
    <section className="agenda__day">
      <h3 className="agenda__date">{formatAgendaDate(dateStr)}</h3>
      {daySlots.map((slot, idx) => (
        <AgendaEntry
          key={slot.id}
          slot={slot}
          dateStr={dateStr}
          idx={idx}
          daySlots={daySlots}
          board={board}
          isAdmin={isAdmin}
        />
      ))}
    </section>
  );
}

export function Agenda({
  board,
  isAdmin,
}: {
  board: ScheduleBoardState;
  isAdmin: boolean;
}) {
  if (board.filteredSlots.length === 0) {
    return (
      <EmptyState
        title="No matching defense slots"
        text="Try adjusting the scope, date, or room filter to see other scheduled sessions."
      />
    );
  }
  return (
    <div className="agenda">
      {board.dates.map((dateStr) => (
        <AgendaDay
          key={dateStr}
          dateStr={dateStr}
          board={board}
          isAdmin={isAdmin}
        />
      ))}
    </div>
  );
}
