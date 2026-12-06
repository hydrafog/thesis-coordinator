"use client";

import { Button } from "@/core/ui/button";
import type { ScheduleBoardState } from "./use-schedule-board";

function ScopeTabs({
  scope,
  setScope,
}: {
  scope: ScheduleBoardState["scope"];
  setScope: ScheduleBoardState["setScope"];
}) {
  return (
    <div className="tabs" role="group" aria-label="Schedule scope">
      <button
        type="button"
        className="tab"
        aria-pressed={scope === "mine"}
        onClick={() => setScope("mine")}
      >
        My Defenses
      </button>
      <button
        type="button"
        className="tab"
        aria-pressed={scope === "all"}
        onClick={() => setScope("all")}
      >
        Full Schedule
      </button>
    </div>
  );
}

export function ScheduleFilters({ board }: { board: ScheduleBoardState }) {
  const {
    scope,
    setScope,
    dateFilter,
    setDateFilter,
    roomFilter,
    setRoomFilter,
  } = board;
  const hasActiveFilters =
    Boolean(dateFilter) || Boolean(roomFilter.trim()) || scope === "mine";

  return (
    <div className="cluster">
      <ScopeTabs scope={scope} setScope={setScope} />

      <input
        type="date"
        aria-label="Filter schedule by date"
        className="input input--sm"
        value={dateFilter}
        onChange={(e) => setDateFilter(e.target.value)}
      />

      <input
        type="search"
        aria-label="Filter schedule by room"
        placeholder="Filter by room..."
        className="input input--sm"
        value={roomFilter}
        onChange={(e) => setRoomFilter(e.target.value)}
      />

      {hasActiveFilters && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setScope("all");
            setDateFilter("");
            setRoomFilter("");
          }}
        >
          Clear filters
        </Button>
      )}
    </div>
  );
}
