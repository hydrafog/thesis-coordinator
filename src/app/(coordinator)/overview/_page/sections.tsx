import React from "react";
import { DateChip } from "@/core/ui/date-chip";
import { EmptyState } from "@/core/ui/empty-state";
import { Metric } from "@/core/ui/metric";
import type { MilestoneView } from "@/features/supervision/domain/milestone";

export function CapacityMetrics({
  used,
  quota,
  pendingCount,
  openDeadlineCount,
}: {
  used: number;
  quota: number;
  pendingCount: number;
  openDeadlineCount: number;
}) {
  return (
    <section className="card">
      <div className="metrics">
        <Metric label="Current students" value={used} unit={`of ${quota}`} />
        <Metric label="Requests to review" value={pendingCount} />
        <Metric label="Open deadlines" value={openDeadlineCount} />
      </div>
    </section>
  );
}

export function DeadlinesSection({
  openCount,
  visibleDue,
}: {
  openCount: number;
  visibleDue: MilestoneView[];
}) {
  return (
    <section className="card">
      <div className="section__head">
        <h2 className="section__label">Upcoming student deadlines</h2>
        <span className="section__count">
          {openCount} {openCount === 1 ? "open deadline" : "open deadlines"}
        </span>
      </div>

      {visibleDue.length === 0 ? (
        <EmptyState
          title="No upcoming student deadlines"
          text="Add a deadline for a supervised student to track progress."
        />
      ) : (
        <div className="records">
          {visibleDue.map((milestone) => (
            <article key={milestone.id} className="record">
              <div className="record__main">
                <span className="person__name">{milestone.title}</span>
                <span className="person__sub">{milestone.studentName}</span>
              </div>
              <DateChip date={milestone.dueAt} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
