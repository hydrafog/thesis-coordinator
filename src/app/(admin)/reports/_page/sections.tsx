import React from "react";
import { Metric } from "@/core/ui/metric";

interface ReportCounts {
  proposedCount: number;
  inProgressCount: number;
  submittedCount: number;
  verifiedDossiersCount: number;
  scheduledSlotsCount: number;
  defendedCount: number;
}

export function ReportMetrics({ counts }: { counts: ReportCounts }) {
  return (
    <div className="metrics">
      <Metric label="Proposed" value={counts.proposedCount} />
      <Metric label="In progress" value={counts.inProgressCount} />
      <Metric label="Submitted" value={counts.submittedCount} />
      <Metric label="Verified dossiers" value={counts.verifiedDossiersCount} />
      <Metric label="Scheduled defenses" value={counts.scheduledSlotsCount} />
      <Metric label="Defended" value={counts.defendedCount} />
    </div>
  );
}

function ScheduleExportRecord() {
  return (
    <div className="record">
      <div className="record__main">
        <span className="person__name">Defense Schedule</span>
        <span className="person__sub">
          All scheduled defense slots with committee, room, candidate, and
          supervisor details.
        </span>
      </div>
      <div className="record__end">
        <a
          href="/api/reports/schedule?format=csv"
          className="btn btn--outline btn--sm"
        >
          Export schedule (CSV)
        </a>
        <a
          href="/api/reports/schedule?format=pdf"
          className="btn btn--primary btn--sm"
        >
          Download PDF
        </a>
      </div>
    </div>
  );
}

function GradesExportRecord() {
  return (
    <div className="record">
      <div className="record__main">
        <span className="person__name">Final Grades Sheet</span>
        <span className="person__sub">
          Candidate defense results, grading session states, and minutes
          finalization status.
        </span>
      </div>
      <div className="record__end">
        <a
          href="/api/reports/grades?format=csv"
          className="btn btn--outline btn--sm"
        >
          Export grades (CSV)
        </a>
        <a
          href="/api/reports/grades?format=pdf"
          className="btn btn--primary btn--sm"
        >
          Download PDF
        </a>
      </div>
    </div>
  );
}

export function ExportsSection() {
  return (
    <section className="card">
      <div className="section__head">
        <h2 className="section__label">Exports</h2>
        <span className="section__count">Comma-separated values (CSV)</span>
      </div>

      <div className="records">
        <ScheduleExportRecord />

        <GradesExportRecord />
      </div>
    </section>
  );
}
