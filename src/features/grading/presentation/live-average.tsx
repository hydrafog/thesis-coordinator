"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { useChannel } from "@/core/events/client";
import { StatusBadge } from "@/core/ui/status-badge";

interface LiveAverageProps {
  defenseSlotId: string;
  average: number | null;
  formatted: string;
  isClosed: boolean;
  totalGradesEntered: number;
  expectedGradesCount: number;
}

export function LiveAverage({
  defenseSlotId,
  average,
  formatted,
  isClosed,
  totalGradesEntered,
  expectedGradesCount,
}: LiveAverageProps) {
  const router = useRouter();

  useChannel(EVENT_CHANNELS.defense(defenseSlotId), {
    [REALTIME_EVENTS.GRADEBOOK_UPDATED]: () => {
      router.refresh();
    },
    [REALTIME_EVENTS.GRADEBOOK_CLOSED]: () => {
      router.refresh();
    },
  });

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
