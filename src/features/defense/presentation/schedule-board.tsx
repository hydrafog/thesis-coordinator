"use client";

import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { useChannel } from "@/core/events/client";
import { EmptyState } from "@/core/ui/empty-state";
import { Agenda } from "./schedule-board/agenda";
import { DeleteSlotDialog } from "./schedule-board/delete-dialog";
import { ScheduleFilters } from "./schedule-board/filters";
import type { ScheduleSlotView } from "./schedule-board/types";
import { useScheduleBoard } from "./schedule-board/use-schedule-board";

export type { ScheduleSlotView } from "./schedule-board/types";

interface ScheduleBoardProps {
  slots: ScheduleSlotView[];
  isAdmin?: boolean;
  currentUserId?: string;
}

function SlotRealtimeWatcher({
  slotId,
  onChanged,
}: {
  slotId: string;
  onChanged: () => void;
}) {
  useChannel(EVENT_CHANNELS.defense(slotId), {
    [REALTIME_EVENTS.DEFENSE_SLOT_CHANGED]: onChanged,
  });
  return null;
}

function EmptySchedule({ isAdmin }: { isAdmin: boolean }) {
  return (
    <EmptyState
      title={isAdmin ? "No defense slots scheduled" : "Not scheduled."}
      text={
        isAdmin
          ? "Create 20-minute defense slots and assign candidates once their dossiers are verified."
          : "Dates are set by the administrator."
      }
    />
  );
}

export function ScheduleBoard({
  slots,
  isAdmin = false,
  currentUserId,
}: ScheduleBoardProps) {
  const board = useScheduleBoard(slots, currentUserId);

  if (slots.length === 0) {
    return <EmptySchedule isAdmin={isAdmin} />;
  }

  return (
    <div className="stack">
      {slots.map((slot) => (
        <SlotRealtimeWatcher
          key={slot.id}
          slotId={slot.id}
          onChanged={board.handleRealtimeChange}
        />
      ))}

      {currentUserId && <ScheduleFilters board={board} />}

      {board.error && (
        <div role="alert" className="feedback feedback--error">
          {board.error}
        </div>
      )}

      <Agenda board={board} isAdmin={isAdmin} />

      <DeleteSlotDialog board={board} />
    </div>
  );
}
