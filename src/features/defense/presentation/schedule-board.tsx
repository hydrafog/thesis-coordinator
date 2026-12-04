"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { useChannel } from "@/core/events/client";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import { useToast } from "@/core/ui/toast";
import { reorderDefenseSlotsAction, deleteDefenseSlotAction } from "../actions";

export interface ScheduleSlotView {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  room: string;
  status: string;
  order: number;
  studentName?: string;
  thesisTitle?: string;
  committeeName?: string;
  supervisorUserId?: string | null;
  committeeMemberUserIds?: string[];
}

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

function formatAgendaDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return parsed.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function slotStatusBadge(status: string): { status: StatusKey; label: string } {
  switch (status) {
    case "COMPLETED":
      return { status: "complete", label: "Completed" };
    case "SCHEDULED":
      return { status: "approved", label: "Scheduled" };
    case "CANCELLED":
      return { status: "rejected", label: "Cancelled" };
    default:
      return { status: "draft", label: "Draft" };
  }
}

export function ScheduleBoard({
  slots,
  isAdmin = false,
  currentUserId,
}: ScheduleBoardProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [slotToDelete, setSlotToDelete] = useState<ScheduleSlotView | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<"mine" | "all">("all");
  const [dateFilter, setDateFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");

  const handleRealtimeChange = useCallback(() => {
    router.refresh();
  }, [router]);

  const filteredSlots = useMemo(() => {
    return slots.filter((slot) => {
      if (currentUserId && scope === "mine") {
        const isSupervisor = slot.supervisorUserId === currentUserId;
        const isCommitteeMember =
          slot.committeeMemberUserIds?.includes(currentUserId) ?? false;
        if (!isSupervisor && !isCommitteeMember) {
          return false;
        }
      }
      if (dateFilter && slot.date.slice(0, 10) !== dateFilter) {
        return false;
      }
      if (
        roomFilter.trim() &&
        !slot.room.toLowerCase().includes(roomFilter.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [slots, currentUserId, scope, dateFilter, roomFilter]);

  const dates = [
    ...new Set(filteredSlots.map((s) => s.date.slice(0, 10))),
  ].sort();

  const handleMove = async (
    daySlots: ScheduleSlotView[],
    dayIndex: number,
    direction: "up" | "down",
  ) => {
    const targetDayIndex = direction === "up" ? dayIndex - 1 : dayIndex + 1;
    if (targetDayIndex < 0 || targetDayIndex >= daySlots.length) {
      return;
    }

    const sourceSlot = daySlots[dayIndex];
    const targetSlot = daySlots[targetDayIndex];
    if (!sourceSlot || !targetSlot) {
      return;
    }

    const sourceIndex = slots.findIndex((s) => s.id === sourceSlot.id);
    const targetIndex = slots.findIndex((s) => s.id === targetSlot.id);
    if (sourceIndex < 0 || targetIndex < 0) {
      return;
    }

    const reordered = [...slots];
    reordered[sourceIndex] = targetSlot;
    reordered[targetIndex] = sourceSlot;

    setError(null);
    setBusySlotId(sourceSlot.id);
    try {
      const res = await reorderDefenseSlotsAction(reordered.map((s) => s.id));
      if (!res.success) {
        const message = res.error || "Failed to reorder defense slots.";
        setError(message);
        showToast({ message, tone: "error" });
      } else {
        router.refresh();
      }
    } catch {
      const message = "Unable to reorder defense slots. Please try again.";
      setError(message);
      showToast({ message, tone: "error" });
    } finally {
      setBusySlotId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!slotToDelete) {
      return;
    }
    const id = slotToDelete.id;
    setError(null);
    setBusySlotId(id);
    try {
      const res = await deleteDefenseSlotAction(id);
      if (!res.success) {
        const message = res.error || "Failed to delete defense slot.";
        setError(message);
        showToast({ message, tone: "error" });
      } else {
        setSlotToDelete(null);
        showToast({ message: "Defense slot deleted.", tone: "success" });
        router.refresh();
      }
    } catch {
      const message = "Unable to delete defense slot. Please try again.";
      setError(message);
      showToast({ message, tone: "error" });
    } finally {
      setBusySlotId(null);
    }
  };

  if (slots.length === 0) {
    return (
      <EmptyState
        title={isAdmin ? "No defense slots scheduled" : "No defense sessions"}
        text={
          isAdmin
            ? "Create 20-minute defense slots and assign candidates once their dossiers are verified."
            : "No defense slot is published yet."
        }
      />
    );
  }

  const hasActiveFilters =
    Boolean(dateFilter) || Boolean(roomFilter.trim()) || scope === "mine";

  return (
    <div className="stack">
      {slots.map((slot) => (
        <SlotRealtimeWatcher
          key={slot.id}
          slotId={slot.id}
          onChanged={handleRealtimeChange}
        />
      ))}

      {currentUserId && (
        <div className="cluster">
          <div className="tabs" role="group" aria-label="Schedule scope">
            <button
              type="button"
              className="tab"
              aria-pressed={scope === "mine"}
              onClick={() => setScope("mine")}
            >
              My Defenses
            </button>
            <button
              type="button"
              className="tab"
              aria-pressed={scope === "all"}
              onClick={() => setScope("all")}
            >
              Full Schedule
            </button>
          </div>

          <input
            type="date"
            aria-label="Filter schedule by date"
            className="input input--sm"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />

          <input
            type="search"
            aria-label="Filter schedule by room"
            placeholder="Filter by room..."
            className="input input--sm"
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
          />

          {hasActiveFilters && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setScope("all");
                setDateFilter("");
                setRoomFilter("");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      {filteredSlots.length === 0 ? (
        <EmptyState
          title="No matching defense slots"
          text="Try adjusting the scope, date, or room filter to see other scheduled sessions."
        />
      ) : (
        <div className="agenda">
          {dates.map((dateStr) => {
            const daySlots = filteredSlots.filter(
              (s) => s.date.slice(0, 10) === dateStr,
            );
            return (
              <section key={dateStr} className="agenda__day">
                <h3 className="agenda__date">{formatAgendaDate(dateStr)}</h3>
                {daySlots.map((slot, idx) => {
                  const badge = slotStatusBadge(slot.status);
                  return (
                    <div key={slot.id} className="agenda__entry">
                      <time
                        className="agenda__time"
                        dateTime={`${dateStr}T${slot.startTime}`}
                      >
                        {slot.startTime}
                      </time>

                      <div className="agenda__info">
                        <span className="person__name">
                          {slot.studentName || "Unassigned slot"}
                        </span>
                        {slot.thesisTitle && (
                          <span className="person__sub">
                            {slot.thesisTitle}
                          </span>
                        )}
                        <span className="person__sub">
                          {slot.committeeName || "No committee"}, Room{" "}
                          {slot.room}
                        </span>
                      </div>

                      <div className="record__end">
                        <span className="agenda__duration">
                          {slot.durationMinutes} min
                        </span>
                        <StatusBadge
                          status={badge.status}
                          label={badge.label}
                        />
                        {isAdmin && (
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
                              disabled={
                                idx === daySlots.length - 1 ||
                                busySlotId !== null
                              }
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
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}

      <Dialog
        id="delete-slot-dialog"
        title="Delete defense slot"
        open={slotToDelete !== null}
        onClose={() => setSlotToDelete(null)}
      >
        {slotToDelete && (
          <div className="form-grid">
            <p>
              Remove the <strong>{slotToDelete.startTime}</strong> slot in Room{" "}
              <strong>{slotToDelete.room}</strong>
              {slotToDelete.studentName
                ? ` for ${slotToDelete.studentName}`
                : ""}
              ? This action cannot be undone.
            </p>
            <div className="dialog__actions">
              <Button
                type="button"
                onClick={() => setSlotToDelete(null)}
                disabled={busySlotId !== null}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={busySlotId !== null}
                onClick={handleConfirmDelete}
              >
                {busySlotId ? "Deleting..." : "Delete slot"}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
