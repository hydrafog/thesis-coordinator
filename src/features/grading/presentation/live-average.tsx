"use client";

import React from "react";
import { StatusBadge } from "@/core/ui/status-badge";

interface LiveAverageProps {
  average: number | null;
  formatted: string;
  isClosed: boolean;
  totalGradesEntered: number;
  expectedGradesCount: number;
}

export function LiveAverage({
  average,
  formatted,
  isClosed,
  totalGradesEntered,
  expectedGradesCount,
}: LiveAverageProps) {
  const displayValue = average !== null && average > 0 ? formatted : "—";

  return (
    <>
      <p
        className="grades__result grades__result--small num"
        id="grade-average"
      >
        {displayValue}
      </p>
      <p className="muted">
        {isClosed
          ? "Finalized"
          : `Scores submitted: ${totalGradesEntered} of ${expectedGradesCount}`}
      </p>
      <div>
        <StatusBadge
          status={isClosed ? "approved" : "pending"}
          label={isClosed ? "Grades locked" : "Live session"}
        />
      </div>
    </>
  );
}
