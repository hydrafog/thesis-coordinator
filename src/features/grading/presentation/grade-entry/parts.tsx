"use client";

import { Button } from "@/core/ui/button";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import { GRADE_MIN, GRADE_MAX } from "../../domain/grade";

export interface CommitteeMemberGradeRow {
  memberId: string;
  name: string;
  role: "PRESIDENT" | "MEMBER";
  currentGrade: number | null;
  criterion?: string;
  weight?: number;
}

interface SelfGradeFormProps {
  memberId: string;
  value: string;
  isSaving: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
}

function SelfGradeForm({
  memberId,
  value,
  isSaving,
  onChange,
  onSave,
}: SelfGradeFormProps) {
  return (
    <form
      className="field"
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      <label className="field__label" htmlFor={`grade-${memberId}`}>
        Your grade
      </label>
      <div className="cluster">
        <input
          id={`grade-${memberId}`}
          type="number"
          min={GRADE_MIN}
          max={GRADE_MAX}
          step="0.01"
          disabled={isSaving}
          className="input"
          placeholder="1.00–10.00"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <Button
          type="submit"
          size="sm"
          variant="primary"
          disabled={isSaving || !value.trim()}
        >
          {isSaving ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  );
}

function GradeReadout({ member }: { member: CommitteeMemberGradeRow }) {
  return (
    <div className="record__end">
      {member.currentGrade !== null ? (
        <span className="num" aria-label={`Grade for ${member.name}`}>
          <strong>{member.currentGrade.toFixed(2)}</strong>
        </span>
      ) : (
        <StatusBadge status="pending" label="Pending" />
      )}
    </div>
  );
}

export interface GradeRowProps {
  member: CommitteeMemberGradeRow;
  isSelf: boolean;
  isClosed: boolean;
  value: string;
  isSaving: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
}

export function GradeRow({
  member,
  isSelf,
  isClosed,
  value,
  isSaving,
  onChange,
  onSave,
}: GradeRowProps) {
  return (
    <div
      className="grades__row"
      data-current-member={isSelf ? "true" : undefined}
    >
      <div className="cluster">
        <Person
          name={member.name}
          sub={member.role === "PRESIDENT" ? "President" : "Committee member"}
        />
        {isSelf && <StatusBadge status="submitted" label="You" />}
      </div>

      {isSelf && !isClosed ? (
        <SelfGradeForm
          memberId={member.memberId}
          value={value}
          isSaving={isSaving}
          onChange={onChange}
          onSave={onSave}
        />
      ) : (
        <GradeReadout member={member} />
      )}
    </div>
  );
}
