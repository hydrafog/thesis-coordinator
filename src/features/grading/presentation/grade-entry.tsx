"use client";

import { GradeRow, type CommitteeMemberGradeRow } from "./grade-entry/parts";
import { useGradeEntry } from "./grade-entry/use-grade-entry";

export type { CommitteeMemberGradeRow };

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
  const { grades, savingMemberId, error, handleInputChange, handleSave } =
    useGradeEntry({
      gradingSessionId,
      currentUserId,
      members,
      onGradeSubmitted,
    });

  return (
    <div className="stack">
      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      <div className="grades">
        {members.map((m) => (
          <GradeRow
            key={m.memberId}
            member={m}
            isSelf={m.memberId === currentUserId}
            isClosed={isClosed}
            value={grades[m.memberId] ?? ""}
            isSaving={savingMemberId === m.memberId}
            onChange={(value) => handleInputChange(m.memberId, value)}
            onSave={() => void handleSave(m.memberId)}
          />
        ))}
      </div>
    </div>
  );
}
