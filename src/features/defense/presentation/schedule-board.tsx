"use client";

import React, { useState } from "react";
import { Button } from "@/core/ui/button";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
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
}

interface ScheduleBoardProps {
  slots: ScheduleSlotView[];
  isAdmin?: boolean;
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

export function ScheduleBoard({ slots, isAdmin = false }: ScheduleBoardProps) {
  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dates = [...new Set(slots.map((s) => s.date.slice(0, 10)))].sort();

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
        setError(res.error || "Failed to reorder defense slots.");
      }
    } catch {
      setError("Unable to reorder defense slots. Please try again.");
    } finally {
      setBusySlotId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this defense slot?")) {
      return;
    }

    setError(null);
    setBusySlotId(id);
    try {
      const res = await deleteDefenseSlotAction(id);
      if (!res.success) {
        setError(res.error || "Failed to delete defense slot.");
      }
    } catch {
      setError("Unable to delete defense slot. Please try again.");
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

  return (
    <div className="agenda">
      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      {dates.map((dateStr) => {
        const daySlots = slots.filter((s) => s.date.slice(0, 10) === dateStr);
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
                      <span className="person__sub">{slot.thesisTitle}</span>
                    )}
                    <span className="person__sub">
                      {slot.committeeName || "No committee"} · Room {slot.room}
                    </span>
                  </div>

                  <div className="record__end">
                    <span className="agenda__duration">
                      {slot.durationMinutes} min
                    </span>
                    <StatusBadge status={badge.status} label={badge.label} />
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
                            idx === daySlots.length - 1 || busySlotId !== null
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
                          onClick={() => handleDelete(slot.id)}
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
  );
}
