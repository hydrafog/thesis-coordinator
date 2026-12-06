"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";
import { filterScheduleSlots } from "./helpers";
import { confirmDeleteSlot, moveSlot } from "./mutations";
import type { ScheduleSlotView } from "./types";

function useBoardStatus() {
  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [slotToDelete, setSlotToDelete] = useState<ScheduleSlotView | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  return {
    busySlotId,
    setBusySlotId,
    slotToDelete,
    setSlotToDelete,
    error,
    setError,
  };
}

function useBoardFilters() {
  const [scope, setScope] = useState<"mine" | "all">("all");
  const [dateFilter, setDateFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  return {
    scope,
    setScope,
    dateFilter,
    setDateFilter,
    roomFilter,
    setRoomFilter,
  };
}

export function useScheduleBoard(
  slots: ScheduleSlotView[],
  currentUserId?: string,
) {
  const router = useRouter();
  const { showToast } = useToast();

  const status = useBoardStatus();
  const filters = useBoardFilters();
  const { scope, dateFilter, roomFilter } = filters;

  const handleRealtimeChange = useCallback(() => {
    router.refresh();
  }, [router]);

  const filteredSlots = useMemo(() => {
    return filterScheduleSlots(slots, {
      currentUserId,
      scope,
      dateFilter,
      roomFilter,
    });
  }, [slots, currentUserId, scope, dateFilter, roomFilter]);

  const dates = [
    ...new Set(filteredSlots.map((s) => s.date.slice(0, 10))),
  ].sort();

  const ctx = { slots, refresh: () => router.refresh(), showToast, ...status };

  return {
    ...status,
    ...filters,
    filteredSlots,
    dates,
    handleRealtimeChange,
    handleMove: (
      daySlots: ScheduleSlotView[],
      dayIndex: number,
      direction: "up" | "down",
    ) => moveSlot(ctx, daySlots, dayIndex, direction),
    handleConfirmDelete: () => confirmDeleteSlot(ctx),
  };
}

export type ScheduleBoardState = ReturnType<typeof useScheduleBoard>;
