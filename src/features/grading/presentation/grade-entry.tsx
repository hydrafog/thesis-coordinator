"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import { useToast } from "@/core/ui/toast";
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
  currentUserId: string;
  members: CommitteeMemberGradeRow[];
  isClosed: boolean;
  onGradeSubmitted?: () => void;
}

export function GradeEntry({
  gradingSessionId,
  currentUserId,
  members,
  isClosed,
  onGradeSubmitted,
}: GradeEntryProps) {
  const router = useRouter();
  const { showToast } = useToast();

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
    if (memberId !== currentUserId) {
      return;
    }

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
        const msg = res.error || "Failed to submit grade.";
        setError(msg);
        showToast({ tone: "error", message: msg });
      } else {
        showToast({
          tone: "success",
          message: `Grade ${num.toFixed(2)} saved.`,
        });
        onGradeSubmitted?.();
        router.refresh();
      }
    } catch {
      const msg = "Unable to submit grade. Please try again.";
      setError(msg);
      showToast({ tone: "error", message: msg });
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
          const isSelf = m.memberId === currentUserId;
          const val = grades[m.memberId] ?? "";
          const isSaving = savingMemberId === m.memberId;

          return (
            <div
              key={m.memberId}
              className="grades__row"
              data-current-member={isSelf ? "true" : undefined}
            >
              <div className="cluster">
                <Person
                  name={m.name}
                  sub={
                    m.role === "PRESIDENT" ? "President" : "Committee member"
                  }
                />
                {isSelf && <StatusBadge status="submitted" label="You" />}
              </div>

              {isSelf && !isClosed ? (
                <form
                  className="field"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSave(m.memberId);
                  }}
                >
                  <label
                    className="field__label"
                    htmlFor={`grade-${m.memberId}`}
                  >
                    Your grade
                  </label>
                  <div className="cluster">
                    <input
                      id={`grade-${m.memberId}`}
                      type="number"
                      min={GRADE_MIN}
                      max={GRADE_MAX}
                      step="0.01"
                      disabled={isSaving}
                      className="input"
                      placeholder="1.00–10.00"
                      value={val}
                      onChange={(e) =>
                        handleInputChange(m.memberId, e.target.value)
                      }
                    />
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      disabled={isSaving || !val.trim()}
                    >
                      {isSaving ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="record__end">
                  {m.currentGrade !== null ? (
                    <span className="num" aria-label={`Grade for ${m.name}`}>
                      <strong>{m.currentGrade.toFixed(2)}</strong>
                    </span>
                  ) : (
                    <StatusBadge status="pending" label="Pending" />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
