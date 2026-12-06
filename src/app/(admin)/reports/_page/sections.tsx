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
    <section className="card">
      <div className="metrics metrics--3">
        <Metric label="Proposed" value={counts.proposedCount} />
        <Metric label="In progress" value={counts.inProgressCount} />
        <Metric label="Submitted" value={counts.submittedCount} />
        <Metric
          label="Verified dossiers"
          value={counts.verifiedDossiersCount}
        />
        <Metric label="Scheduled defenses" value={counts.scheduledSlotsCount} />
        <Metric label="Defended" value={counts.defendedCount} />
      </div>
    </section>
  );
}

function ScheduleExportRecord() {
  return (
    <div className="record">
      <div className="record__main">
        <span className="person__name">Defense Schedule</span>
        <span className="person__sub">
          Scheduled defense slots with committee, room, candidate, and advisor
          details.
        </span>
      </div>
      <div className="record__end">
        <a href="/api/reports/schedule?format=csv" className="btn btn--sm">
          Export CSV
        </a>
        <a
          href="/api/reports/schedule?format=pdf"
          className="btn btn--tonal btn--sm"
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
          Candidate defense results, grading states, and minutes finalization
          status.
        </span>
      </div>
      <div className="record__end">
        <a href="/api/reports/grades?format=csv" className="btn btn--sm">
          Export CSV
        </a>
        <a
          href="/api/reports/grades?format=pdf"
          className="btn btn--tonal btn--sm"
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
        <span className="section__count">CSV and PDF</span>
      </div>

      <div className="records">
        <ScheduleExportRecord />
        <GradesExportRecord />
      </div>
    </section>
  );
}
