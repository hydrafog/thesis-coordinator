"use client";

import Link from "next/link";
import type { ConflictDetail } from "../../domain/defense-slot";
import type { useSlotEditor } from "./use-slot-editor";

export type SlotEditorForm = ReturnType<typeof useSlotEditor>;

function FieldConflicts({ details }: { details: ConflictDetail[] }) {
  return details.length > 0 ? (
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
}

export function DateField({ form }: { form: SlotEditorForm }) {
  return (
    <div className="field">
      <label htmlFor="slot-date" className="field__label">
        Defense date
      </label>
      <input
        id="slot-date"
        type="date"
        required
        className="input"
        value={form.date}
        onChange={(e) => {
          form.setDate(e.target.value);
          form.clearFieldConflict("time");
        }}
      />
    </div>
  );
}

export function TimeField({ form }: { form: SlotEditorForm }) {
  const timeConflicts = form.getFieldConflicts("time");
  return (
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
        value={form.startTime}
        onChange={(e) => {
          form.setStartTime(e.target.value);
          form.clearFieldConflict("time");
        }}
      />
      <FieldConflicts details={timeConflicts} />
    </div>
  );
}

export function RoomField({ form }: { form: SlotEditorForm }) {
  const roomConflicts = form.getFieldConflicts("room");
  return (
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
        value={form.room}
        onChange={(e) => {
          form.setRoom(e.target.value);
          form.clearFieldConflict("room");
        }}
      />
      <FieldConflicts details={roomConflicts} />
    </div>
  );
}

export function CommitteeField({
  form,
  committees,
}: {
  form: SlotEditorForm;
  committees: Array<{ id: string; name: string }>;
}) {
  const committeeConflicts = form.getFieldConflicts("committee");
  return (
    <div className="field">
      <label htmlFor="slot-committee" className="field__label">
        Committee
      </label>
      <select
        id="slot-committee"
        className="select"
        aria-invalid={committeeConflicts.length > 0 ? "true" : undefined}
        value={form.committeeId}
        onChange={(e) => {
          form.setCommitteeId(e.target.value);
          form.clearFieldConflict("committee");
        }}
      >
        <option value="">Select committee...</option>
        {committees.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <FieldConflicts details={committeeConflicts} />
    </div>
  );
}

export function ThesisField({
  form,
  verifiedTheses,
}: {
  form: SlotEditorForm;
  verifiedTheses: Array<{ id: string; title: string; studentName: string }>;
}) {
  const thesisConflicts = form.getFieldConflicts("thesis");
  return (
    <div className="field">
      <label htmlFor="slot-thesis" className="field__label">
        Candidate (verified dossier required)
      </label>
      <select
        id="slot-thesis"
        className="select"
        aria-invalid={thesisConflicts.length > 0 ? "true" : undefined}
        value={form.thesisId}
        onChange={(e) => {
          form.setThesisId(e.target.value);
          form.clearFieldConflict("thesis");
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
        <Link href="/dossiers" onClick={form.handleClose}>
          Open Dossiers
        </Link>
      </p>
      <FieldConflicts details={thesisConflicts} />
    </div>
  );
}
