"use client";

import React, { useMemo } from "react";
import { EmptyState } from "@/core/ui/empty-state";
import {
  PageTopbarTriggers,
  useInspector,
  type TopbarTriggerItem,
} from "@/core/ui/inspector";

export interface CommitteeSummaryItem {
  id: string;
  name: string;
  room: string | null;
  count: number;
}

export function AdminScheduleTriggers({
  committeeSummaries,
  slotCount,
}: {
  committeeSummaries: CommitteeSummaryItem[];
  slotCount: number;
}) {
  const { toggleInspector } = useInspector();

  const triggers = useMemo<TopbarTriggerItem[]>(
    () => [
      {
        id: "committees",
        label: "Committees",
        icon: "users-line",
        onSelect: () =>
          toggleInspector({
            id: "committees",
            title: "Defense committees",
            subtitle: `${slotCount} ${slotCount === 1 ? "scheduled slot" : "scheduled slots"}, 20 min each`,
            body:
              committeeSummaries.length > 0 ? (
                <div className="records">
                  {committeeSummaries.map((item) => (
                    <div key={item.id} className="record">
                      <div className="record__main">
                        <span className="person__name">{item.name}</span>
                        <span className="person__sub">
                          {item.room ? `Room ${item.room}, ` : ""}20 min per
                          student
                        </span>
                      </div>
                      <span className="mono muted">
                        {item.count} {item.count === 1 ? "slot" : "slots"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No committees configured"
                  text="Create a committee to assign defense slots."
                />
              ),
          }),
      },
    ],
    [committeeSummaries, slotCount, toggleInspector],
  );

  return <PageTopbarTriggers items={triggers} />;
}
