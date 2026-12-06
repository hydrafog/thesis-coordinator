"use client";

import Link from "next/link";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Person } from "@/core/ui/person";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/table";
import type { ScheduleSlotView } from "../schedule-board";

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

function SlotRow({ slot }: { slot: ScheduleSlotView }) {
  return (
    <TableRow>
      <TableCell>
        <div className="meta-pills">
          <span className="meta-pill">{shortDate(slot.date)}</span>
          <span className="meta-pill">{slot.startTime}</span>
          <span className="meta-pill">{slot.durationMinutes} min</span>
        </div>
      </TableCell>
      <TableCell>
        <Person
          name={slot.studentName ?? "Unassigned"}
          sub={slot.thesisTitle}
          size="sm"
        />
      </TableCell>
      <TableCell>{slot.committeeName ?? "Not assigned"}</TableCell>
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
  );
}

export function DefenseTabNav({
  activeTab,
}: {
  activeTab: "schedule" | "grading";
}) {
  return (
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
  );
}

function ScheduleToolbar({
  count,
  query,
  onQueryChange,
}: {
  count: number;
  query: string;
  onQueryChange: (value: string) => void;
}) {
  return (
    <div className="toolbar">
      <span className="mono muted">
        {count} {count === 1 ? "defense slot" : "defense slots"}
      </span>
      <label className="search-field" htmlFor="schedule-search">
        <span className="sr-only">Search schedule</span>
        <Icon name="search-line" small />
        <input
          className="input"
          id="schedule-search"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search student, room, or committee"
        />
      </label>
    </div>
  );
}

function ScheduleResults({
  slots,
  filteredSlots,
}: {
  slots: ScheduleSlotView[];
  filteredSlots: ScheduleSlotView[];
}) {
  if (slots.length === 0) {
    return (
      <section className="card">
        <EmptyState
          title="No defense slots scheduled"
          text="Published 20-minute defense sessions appear here."
        />
      </section>
    );
  }
  if (filteredSlots.length === 0) {
    return (
      <section className="card">
        <EmptyState
          title="No matching sessions"
          text="Clear the search to view all defense slots."
        />
      </section>
    );
  }
  return (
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
          <SlotRow key={slot.id} slot={slot} />
        ))}
      </TableBody>
    </Table>
  );
}

export function ScheduleView({
  slots,
  filteredSlots,
  query,
  onQueryChange,
}: {
  slots: ScheduleSlotView[];
  filteredSlots: ScheduleSlotView[];
  query: string;
  onQueryChange: (value: string) => void;
}) {
  return (
    <>
      <ScheduleToolbar
        count={filteredSlots.length}
        query={query}
        onQueryChange={onQueryChange}
      />

      <ScheduleResults slots={slots} filteredSlots={filteredSlots} />
    </>
  );
}
