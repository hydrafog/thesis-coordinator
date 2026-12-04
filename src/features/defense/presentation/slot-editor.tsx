"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { useToast } from "@/core/ui/toast";
import { scheduleDefenseSlotAction } from "../actions";
import type { ConflictDetail, ConflictField } from "../domain/defense-slot";

interface SlotEditorProps {
  isOpen: boolean;
  onClose: () => void;
  committees: Array<{ id: string; name: string }>;
  verifiedTheses: Array<{
    id: string;
    title: string;
    studentName: string;
  }>;
}

export function SlotEditor({
  isOpen,
  onClose,
  committees,
  verifiedTheses,
}: SlotEditorProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [room, setRoom] = useState("");
  const [committeeId, setCommitteeId] = useState("");
  const [thesisId, setThesisId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [conflictDetails, setConflictDetails] = useState<ConflictDetail[]>([]);
  const [loading, setLoading] = useState(false);

  const getFieldConflicts = (field: ConflictField) =>
    conflictDetails.filter((detail) => detail.field === field);

  const clearFieldConflict = (field: ConflictField) => {
    setConflictDetails((prev) => prev.filter((d) => d.field !== field));
  };

  const handleClose = () => {
    setError(null);
    setConflictDetails([]);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConflictDetails([]);
    setLoading(true);

    try {
      const res = await scheduleDefenseSlotAction({
        date,
        startTime,
        room: room.trim(),
        committeeId: committeeId || undefined,
        thesisId: thesisId || undefined,
      });

      if (!res.success) {
        setError(res.error || "Failed to schedule slot.");
        if (res.conflictDetails && res.conflictDetails.length > 0) {
          setConflictDetails(res.conflictDetails);
        }
      } else {
        setDate("");
        setStartTime("09:00");
        setRoom("");
        setCommitteeId("");
        setThesisId("");
        setConflictDetails([]);
        showToast({ message: "Defense slot scheduled.", tone: "success" });
        onClose();
        router.refresh();
      }
    } catch {
      setError("Unable to schedule defense slot. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const timeConflicts = getFieldConflicts("time");
  const roomConflicts = getFieldConflicts("room");
  const committeeConflicts = getFieldConflicts("committee");
  const thesisConflicts = getFieldConflicts("thesis");

  const renderFieldConflicts = (details: ConflictDetail[]) =>
    details.length > 0 ? (
      <div className="feedback feedback--error" role="alert">
        {details.map((detail, index) => (
          <p key={`${detail.field}-${detail.conflictingSlotId ?? index}`}>
            {detail.reason}
            {detail.conflictingSlotId
              ? ` (Conflicting slot: ${detail.conflictingSlotId})`
              : ""}
          </p>
        ))}
      </div>
    ) : null;

  return (
    <Dialog
      id="slot-editor-dialog"
      title="Schedule 20-minute defense slot"
      open={isOpen}
      onClose={handleClose}
    >
      <form onSubmit={handleSubmit} className="form-grid">
        {error && conflictDetails.length === 0 && (
          <div role="alert" className="feedback feedback--error">
            {error}
          </div>
        )}

        <div className="field">
          <label htmlFor="slot-date" className="field__label">
            Defense date
          </label>
          <input
            id="slot-date"
            type="date"
            required
            className="input"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              clearFieldConflict("time");
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="slot-time" className="field__label">
            Start time (20 min window)
          </label>
          <input
            id="slot-time"
            type="time"
            required
            className="input"
            aria-invalid={timeConflicts.length > 0 ? "true" : undefined}
            value={startTime}
            onChange={(e) => {
              setStartTime(e.target.value);
              clearFieldConflict("time");
            }}
          />
          {renderFieldConflicts(timeConflicts)}
        </div>

        <div className="field">
          <label htmlFor="slot-room" className="field__label">
            Room or location
          </label>
          <input
            id="slot-room"
            type="text"
            required
            placeholder="e.g. B204 or Online"
            className="input"
            aria-invalid={roomConflicts.length > 0 ? "true" : undefined}
            value={room}
            onChange={(e) => {
              setRoom(e.target.value);
              clearFieldConflict("room");
            }}
          />
          {renderFieldConflicts(roomConflicts)}
        </div>

        <div className="field">
          <label htmlFor="slot-committee" className="field__label">
            Committee
          </label>
          <select
            id="slot-committee"
            className="select"
            aria-invalid={committeeConflicts.length > 0 ? "true" : undefined}
            value={committeeId}
            onChange={(e) => {
              setCommitteeId(e.target.value);
              clearFieldConflict("committee");
            }}
          >
            <option value="">Select committee...</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {renderFieldConflicts(committeeConflicts)}
        </div>

        <div className="field">
          <label htmlFor="slot-thesis" className="field__label">
            Candidate (verified dossier required)
          </label>
          <select
            id="slot-thesis"
            className="select"
            aria-invalid={thesisConflicts.length > 0 ? "true" : undefined}
            value={thesisId}
            onChange={(e) => {
              setThesisId(e.target.value);
              clearFieldConflict("thesis");
            }}
          >
            <option value="">Select candidate thesis...</option>
            {verifiedTheses.map((t) => (
              <option key={t.id} value={t.id}>
                {t.studentName} — {t.title}
              </option>
            ))}
          </select>
          <p className="person__sub">
            {verifiedTheses.length === 0
              ? "No verified dossiers are ready yet. "
              : ""}
            Only theses with Verified dossiers can be scheduled.{" "}
            <Link href="/dossiers" onClick={handleClose}>
              Open Dossiers
            </Link>
          </p>
          {renderFieldConflicts(thesisConflicts)}
        </div>

        <div className="dialog__actions">
          <Button type="button" onClick={handleClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? "Checking conflicts..." : "Save slot"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
