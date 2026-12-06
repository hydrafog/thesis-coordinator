import React from "react";
import { Panel } from "@/core/ui/panel";

interface CommitteeSummary {
  id: string;
  name: string;
  room: string | null;
  count: number;
}

export function CommitteesPanel({
  committeeSummaries,
}: {
  committeeSummaries: CommitteeSummary[];
}) {
  return (
    <Panel id="schedule-committees" title="Committees">
      {committeeSummaries.length > 0 ? (
        <div className="kv">
          {committeeSummaries.map((item) => (
            <div key={item.id} className="kv__row">
              <span className="kv__value">{item.name}</span>
              <span className="kv__key">
                {item.room ? `Room ${item.room}, ` : ""}
                {item.count} {item.count === 1 ? "slot" : "slots"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted-block">Not assigned.</p>
      )}
    </Panel>
  );
}

export function SessionFormatPanel({ slotCount }: { slotCount: number }) {
  return (
    <Panel id="schedule-format" title="Session format">
      <div className="kv">
        <div className="kv__row">
          <span className="kv__key">Presentation</span>
          <span className="kv__value">20 min</span>
        </div>
        <div className="kv__row">
          <span className="kv__key">Published slots</span>
          <span className="kv__value num">{slotCount}</span>
        </div>
      </div>
    </Panel>
  );
}
