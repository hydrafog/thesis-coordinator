"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast, type ToastInput } from "@/core/ui/toast";
import { submitGradeAction } from "../../actions";
import { GRADE_MIN, GRADE_MAX } from "../../domain/grade";

interface GradeEntryOptions {
  gradingSessionId: string;
  currentUserId: string;
  members: Array<{ memberId: string; currentGrade: number | null }>;
  onGradeSubmitted: (() => void) | undefined;
}

function initialGrades(
  members: GradeEntryOptions["members"],
): Record<string, string> {
  const initial: Record<string, string> = {};
  for (const m of members) {
    initial[m.memberId] = m.currentGrade !== null ? String(m.currentGrade) : "";
  }
  return initial;
}

function parseGradeInput(raw: string): number | null {
  const rawVal = raw.trim();
  const num = Number(rawVal);

  if (!rawVal || !Number.isFinite(num) || num < GRADE_MIN || num > GRADE_MAX) {
    return null;
  }
  return num;
}

interface SaveContext {
  gradingSessionId: string;
  onGradeSubmitted: (() => void) | undefined;
  refresh: () => void;
  setError: (message: string | null) => void;
  showToast: (input: ToastInput) => void;
}

async function submitMemberGrade(
  ctx: SaveContext,
  memberId: string,
  num: number,
): Promise<void> {
  try {
    const res = await submitGradeAction({
      gradingSessionId: ctx.gradingSessionId,
      memberId,
      value: num,
    });

    if (!res.success) {
      const msg = res.error || "Failed to submit grade.";
      ctx.setError(msg);
      ctx.showToast({ tone: "error", message: msg });
    } else {
      ctx.showToast({
        tone: "success",
        message: `Grade ${num.toFixed(2)} saved.`,
      });
      ctx.onGradeSubmitted?.();
      ctx.refresh();
    }
  } catch {
    const msg = "Unable to submit grade. Please try again.";
    ctx.setError(msg);
    ctx.showToast({ tone: "error", message: msg });
  }
}

function useGradeDrafts(members: GradeEntryOptions["members"]) {
  const [grades, setGrades] = useState<Record<string, string>>(() =>
    initialGrades(members),
  );

  const handleInputChange = (memberId: string, value: string) => {
    setGrades((prev) => ({ ...prev, [memberId]: value }));
  };

  return { grades, handleInputChange };
}

export function useGradeEntry(options: GradeEntryOptions) {
  const { gradingSessionId, currentUserId, members, onGradeSubmitted } =
    options;
  const router = useRouter();
  const { showToast } = useToast();

  const { grades, handleInputChange } = useGradeDrafts(members);

  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (memberId: string) => {
    if (memberId !== currentUserId) {
      return;
    }

    const num = parseGradeInput(grades[memberId] ?? "");

    if (num === null) {
      setError(`Grade must be between ${GRADE_MIN} and ${GRADE_MAX}.`);
      return;
    }

    setError(null);
    setSavingMemberId(memberId);

    try {
      await submitMemberGrade(
        {
          gradingSessionId,
          onGradeSubmitted,
          refresh: () => router.refresh(),
          setError,
          showToast,
        },
        memberId,
        num,
      );
    } finally {
      setSavingMemberId(null);
    }
  };

  return { grades, savingMemberId, error, handleInputChange, handleSave };
}
