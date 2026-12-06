"use client";

import React, { useMemo, useState } from "react";
import { EmptyState } from "@/core/ui/empty-state";
import {
  PageTopbarTriggers,
  useInspector,
  type InspectorPayload,
  type TopbarTriggerItem,
} from "@/core/ui/inspector";
import type { ScheduleSlotView } from "./schedule-board";
import { DefenseTabNav, ScheduleView } from "./defense-tabs/schedule";

export interface CommitteeSummary {
  name: string;
  room: string;
  count: number;
}

export interface DefenseTabsProps {
  activeTab: "schedule" | "grading";
  slots: ScheduleSlotView[];
  committees: CommitteeSummary[];
  gradingContent?: React.ReactNode;
}

function filterSlots(slots: ScheduleSlotView[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) {
    return slots;
  }
  return slots.filter((slot) =>
    [
      slot.studentName ?? "",
      slot.date,
      slot.startTime,
      slot.room,
      slot.committeeName ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
}

function CommitteesInspectorBody({
  committees,
}: {
  committees: CommitteeSummary[];
}) {
  if (committees.length === 0) {
    return (
      <EmptyState
        title="No committees scheduled"
        text="Defense committees appear once slots are published."
      />
    );
  }
  return (
    <div className="records">
      {committees.map((item) => (
        <div key={item.name} className="record">
          <div className="record__main">
            <span className="person__name">{item.name}</span>
            <span className="person__sub">
              Room {item.room}, 20 min per student
            </span>
          </div>
          <span className="mono muted">
            {item.count} {item.count === 1 ? "slot" : "slots"}
          </span>
        </div>
      ))}
    </div>
  );
}

function committeesTrigger(
  toggleInspector: (payload: InspectorPayload) => void,
  committees: CommitteeSummary[],
  slotCount: number,
): TopbarTriggerItem {
  return {
    id: "committees",
    label: "Committees",
    icon: "users-line",
    onSelect: () =>
      toggleInspector({
        id: "committees",
        title: "Defense committees",
        subtitle: `${slotCount} ${slotCount === 1 ? "scheduled slot" : "scheduled slots"}`,
        body: <CommitteesInspectorBody committees={committees} />,
      }),
  };
}

export function DefenseTabs({
  activeTab,
  slots,
  committees,
  gradingContent,
}: DefenseTabsProps) {
  const { toggleInspector } = useInspector();
  const [query, setQuery] = useState("");

  const filteredSlots = useMemo(
    () => filterSlots(slots, query),
    [slots, query],
  );

  const triggers = useMemo<TopbarTriggerItem[]>(() => {
    if (activeTab === "grading") {
      return [
        {
          id: "grade-candidate",
          label: "Candidate details",
          icon: "user-3-line",
          onSelect: () =>
            toggleInspector({
              id: "grade-candidate",
              title: "Candidate details",
              subtitle:
                slots.length > 0
                  ? `${slots.length} scheduled ${slots.length === 1 ? "slot" : "slots"}`
                  : "No candidates scheduled",
              body:
                slots.length > 0 ? (
                  <CommitteesInspectorBody committees={committees} />
                ) : (
                  <EmptyState
                    title="No candidate selected"
                    text="Scheduled defense candidates appear here once slots are published."
                  />
                ),
            }),
        },
      ];
    }
    return [committeesTrigger(toggleInspector, committees, slots.length)];
  }, [activeTab, toggleInspector, committees, slots.length]);

  return (
    <div className="stack">
      <PageTopbarTriggers items={triggers} />

      <DefenseTabNav activeTab={activeTab} />

      {activeTab === "grading" ? (
        gradingContent
      ) : (
        <ScheduleView
          slots={slots}
          filteredSlots={filteredSlots}
          query={query}
          onQueryChange={setQuery}
        />
      )}
    </div>
  );
}
