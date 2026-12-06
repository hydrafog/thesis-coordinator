"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import {
  PageTopbarTriggers,
  useInspector,
  type TopbarTriggerItem,
} from "@/core/ui/inspector";
import { Person } from "@/core/ui/person";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/table";
import type { ScheduleSlotView } from "./schedule-board";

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

function shortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso.slice(0, 10);
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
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

export function DefenseTabs({
  activeTab,
  slots,
  committees,
  gradingContent,
}: DefenseTabsProps) {
  const { toggleInspector } = useInspector();
  const [query, setQuery] = useState("");

  const filteredSlots = useMemo(() => {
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
  }, [slots, query]);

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
            subtitle: `${slots.length} ${slots.length === 1 ? "scheduled slot" : "scheduled slots"}`,
            body: <CommitteesInspectorBody committees={committees} />,
          }),
      },
    ],
    [toggleInspector, committees, slots.length],
  );

  return (
    <div className="stack">
      <PageTopbarTriggers items={triggers} />

      <div className="tabs" role="tablist" aria-label="Defense views">
        <Link
          className="tab"
          role="tab"
          href="/coordinator/schedule"
          aria-selected={activeTab === "schedule"}
        >
          Schedule
        </Link>
        <Link
          className="tab"
          role="tab"
          href="/coordinator/schedule?tab=grading"
          aria-selected={activeTab === "grading"}
        >
          Grading
        </Link>
      </div>

      {activeTab === "grading" ? (
        gradingContent
      ) : (
        <>
          <div className="toolbar">
            <span className="mono muted">
              {filteredSlots.length}{" "}
              {filteredSlots.length === 1 ? "defense slot" : "defense slots"}
            </span>
            <label className="search-field" htmlFor="schedule-search">
              <span className="sr-only">Search schedule</span>
              <Icon name="search-line" small />
              <input
                className="input"
                id="schedule-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search student, room, or committee"
              />
            </label>
          </div>

          {slots.length === 0 ? (
            <section className="card">
              <EmptyState
                title="No defense slots scheduled"
                text="Published 20-minute defense sessions appear here."
              />
            </section>
          ) : filteredSlots.length === 0 ? (
            <section className="card">
              <EmptyState
                title="No matching sessions"
                text="Clear the search to view all defense slots."
              />
            </section>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date &amp; time</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Committee</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Grading</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSlots.map((slot) => (
                  <TableRow key={slot.id}>
                    <TableCell>
                      <div className="meta-pills">
                        <span className="meta-pill">
                          {shortDate(slot.date)}
                        </span>
                        <span className="meta-pill">{slot.startTime}</span>
                        <span className="meta-pill">
                          {slot.durationMinutes} min
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Person
                        name={slot.studentName ?? "Unassigned"}
                        sub={slot.thesisTitle}
                        size="sm"
                      />
                    </TableCell>
                    <TableCell>
                      {slot.committeeName ?? "Not assigned"}
                    </TableCell>
                    <TableCell className="mono">Room {slot.room}</TableCell>
                    <TableCell>
                      <Link
                        className="btn btn--sm"
                        href={`/coordinator/schedule?tab=grading&slotId=${encodeURIComponent(slot.id)}`}
                      >
                        Grade
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </>
      )}
    </div>
  );
}
