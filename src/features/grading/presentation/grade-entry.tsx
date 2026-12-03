"use client";

import React, { useState } from "react";
import { Button } from "@/core/ui/button";
import { Person } from "@/core/ui/person";
import { submitGradeAction } from "../actions";
import { GRADE_MIN, GRADE_MAX } from "../domain/grade";

export interface CommitteeMemberGradeRow {
  memberId: string;
  name: string;
  role: "PRESIDENT" | "MEMBER";
  currentGrade: number | null;
  criterion?: string;
  weight?: number;
}

interface GradeEntryProps {
  gradingSessionId: string;
  members: CommitteeMemberGradeRow[];
  isClosed: boolean;
  onGradeSubmitted?: () => void;
}

export function GradeEntry({
  gradingSessionId,
  members,
  isClosed,
  onGradeSubmitted,
}: GradeEntryProps) {
  const [grades, setGrades] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const m of members) {
      initial[m.memberId] =
        m.currentGrade !== null ? String(m.currentGrade) : "";
    }
    return initial;
  });

  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (memberId: string, value: string) => {
    setGrades((prev) => ({ ...prev, [memberId]: value }));
  };

  const handleSave = async (memberId: string) => {
    const rawVal = (grades[memberId] ?? "").trim();
    const num = Number(rawVal);

    if (
      !rawVal ||
      !Number.isFinite(num) ||
      num < GRADE_MIN ||
      num > GRADE_MAX
    ) {
      setError(`Grade must be between ${GRADE_MIN} and ${GRADE_MAX}.`);
      return;
    }

    setError(null);
    setSavingMemberId(memberId);

    try {
      const res = await submitGradeAction({
        gradingSessionId,
        memberId,
        value: num,
      });

      if (!res.success) {
        setError(res.error || "Failed to submit grade.");
      } else if (onGradeSubmitted) {
        onGradeSubmitted();
      }
    } catch {
      setError("Unable to submit grade. Please try again.");
    } finally {
      setSavingMemberId(null);
    }
  };

  return (
    <div className="stack">
      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      <div className="grades">
        {members.map((m) => {
          const val = grades[m.memberId] ?? "";
          const isSaving = savingMemberId === m.memberId;

          return (
            <div key={m.memberId} className="grades__row">
              <Person
                name={m.name}
                sub={m.role === "PRESIDENT" ? "President" : "Committee member"}
              />

              <form
                className="field"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSave(m.memberId);
                }}
              >
                <label className="field__label" htmlFor={`grade-${m.memberId}`}>
                  Grade
                </label>
                <div className="cluster">
                  <input
                    id={`grade-${m.memberId}`}
                    type="number"
                    min={GRADE_MIN}
                    max={GRADE_MAX}
                    step="0.01"
                    disabled={isClosed || isSaving}
                    className="input"
                    placeholder="1.00–10.00"
                    value={val}
                    onChange={(e) =>
                      handleInputChange(m.memberId, e.target.value)
                    }
                  />

                  {!isClosed && (
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isSaving || !val.trim()}
                    >
                      {isSaving ? "Saving..." : "Save"}
                    </Button>
                  )}
                </div>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
