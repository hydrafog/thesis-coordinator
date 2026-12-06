"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";
import { scheduleDefenseSlotAction } from "../../actions";
import type { ConflictDetail, ConflictField } from "../../domain/defense-slot";

function useSlotFormState() {
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [room, setRoom] = useState("");
  const [committeeId, setCommitteeId] = useState("");
  const [thesisId, setThesisId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [conflictDetails, setConflictDetails] = useState<ConflictDetail[]>([]);
  const [loading, setLoading] = useState(false);

  return {
    date,
    setDate,
    startTime,
    setStartTime,
    room,
    setRoom,
    committeeId,
    setCommitteeId,
    thesisId,
    setThesisId,
    error,
    setError,
    conflictDetails,
    setConflictDetails,
    loading,
    setLoading,
  };
}

type SlotFormState = ReturnType<typeof useSlotFormState>;

async function submitSlot(state: SlotFormState, onSaved: () => void) {
  state.setError(null);
  state.setConflictDetails([]);
  state.setLoading(true);

  try {
    const res = await scheduleDefenseSlotAction({
      date: state.date,
      startTime: state.startTime,
      room: state.room.trim(),
      committeeId: state.committeeId || undefined,
      thesisId: state.thesisId || undefined,
    });

    if (!res.success) {
      state.setError(res.error || "Failed to schedule slot.");
      if (res.conflictDetails && res.conflictDetails.length > 0) {
        state.setConflictDetails(res.conflictDetails);
      }
    } else {
      state.setDate("");
      state.setStartTime("09:00");
      state.setRoom("");
      state.setCommitteeId("");
      state.setThesisId("");
      state.setConflictDetails([]);
      onSaved();
    }
  } catch {
    state.setError("Unable to schedule defense slot. Please try again.");
  } finally {
    state.setLoading(false);
  }
}

export function useSlotEditor(onClose: () => void) {
  const router = useRouter();
  const { showToast } = useToast();
  const state = useSlotFormState();

  const getFieldConflicts = (field: ConflictField) =>
    state.conflictDetails.filter((detail) => detail.field === field);

  const clearFieldConflict = (field: ConflictField) => {
    state.setConflictDetails((prev) => prev.filter((d) => d.field !== field));
  };

  const handleClose = () => {
    state.setError(null);
    state.setConflictDetails([]);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitSlot(state, () => {
      showToast({ message: "Defense slot scheduled.", tone: "success" });
      onClose();
      router.refresh();
    });
  };

  return {
    ...state,
    getFieldConflicts,
    clearFieldConflict,
    handleClose,
    handleSubmit,
  };
}
