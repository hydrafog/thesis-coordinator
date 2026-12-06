"use client";

import React from "react";
import Link from "next/link";
import { Dialog } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import type { SupervisedThesisOption } from "../../domain/assignment";
import type { MilestoneView } from "../../domain/milestone";
import { DeadlineForm } from "../deadline-form";
import { DeadlinesSection, RosterTable } from "../student-detail-inspector";
import type { StudentTableState } from "./use-student-table";

export function StudentTableTabs({
  initialTab,
  acceptedCount,
  quota,
}: {
  initialTab: "roster" | "feedback";
  acceptedCount: number;
  quota: number;
}) {
  return (
    <div className="toolbar">
      <div className="tabs" role="tablist" aria-label="My Students views">
        <Link
          className="tab"
          role="tab"
          href="/students"
          aria-selected={initialTab === "roster"}
        >
          Requests &amp; Students
        </Link>
        <Link
          className="tab"
          role="tab"
          href="/students?tab=feedback"
          aria-selected={initialTab === "feedback"}
        >
          Chapter Feedback &amp; Deadlines
        </Link>
      </div>
      <span className="mono muted">
        {acceptedCount} of {quota} students
      </span>
    </div>
  );
}

export function FeedbackView({
  feedbackContent,
  milestones,
  canAdd,
  table,
}: {
  feedbackContent: React.ReactNode;
  milestones: MilestoneView[];
  canAdd: boolean;
  table: StudentTableState;
}) {
  return (
    <div className="stack">
      {feedbackContent}
      <DeadlinesSection
        milestones={milestones}
        canAdd={canAdd}
        onAdd={() => {
          table.setDefaultThesisId(undefined);
          table.setAddOpen(true);
        }}
      />
    </div>
  );
}

function RosterToolbar({ table }: { table: StudentTableState }) {
  const { counts, filter, setFilter, query, setQuery } = table;
  const filterTabs = [
    ["needs-action", `Needs action (${counts["needs-action"]})`],
    ["current", `Current students (${counts.current})`],
    ["archive", `Archive (${counts.archive})`],
  ] as const;

  return (
    <div className="toolbar">
      <div className="tabs" role="group" aria-label="Filter students">
        {filterTabs.map(([key, label]) => (
          <button
            key={key}
            className="tab"
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="search-field" htmlFor="students-search">
        <span className="sr-only">Search student or topic</span>
        <Icon name="search-line" small />
        <input
          className="input"
          id="students-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search student or topic"
        />
      </label>
    </div>
  );
}

function RosterContent({
  proposals,
  milestones,
  table,
}: {
  proposals: ProposalView[];
  milestones: MilestoneView[];
  table: StudentTableState;
}) {
  const { visible, query, openProposalDetails } = table;
  if (proposals.length === 0) {
    return (
      <section className="card">
        <EmptyState
          title="No students yet"
          text="When students send thesis requests, they appear here."
        />
      </section>
    );
  }
  if (visible.length === 0) {
    return (
      <section className="card">
        <EmptyState
          title={query ? "No matching students" : "Nothing in this view"}
          text={
            query
              ? "Try a different name or clear the search."
              : "Switch filters above to see other students."
          }
        />
      </section>
    );
  }
  return (
    <RosterTable
      visible={visible}
      milestones={milestones}
      onSelect={openProposalDetails}
    />
  );
}

export function RosterView({
  proposals,
  milestones,
  table,
}: {
  proposals: ProposalView[];
  milestones: MilestoneView[];
  table: StudentTableState;
}) {
  return (
    <>
      <RosterToolbar table={table} />
      <RosterContent
        proposals={proposals}
        milestones={milestones}
        table={table}
      />
    </>
  );
}

export function AddDeadlineDialog({
  theses,
  table,
}: {
  theses: SupervisedThesisOption[];
  table: StudentTableState;
}) {
  const { addOpen, setAddOpen, defaultThesisId, router } = table;
  return (
    <Dialog
      open={addOpen}
      onClose={() => setAddOpen(false)}
      title="Add student deadline"
    >
      <DeadlineForm
        theses={theses}
        defaultThesisId={defaultThesisId}
        onSuccess={() => {
          setAddOpen(false);
          router.refresh();
        }}
        onCancel={() => setAddOpen(false)}
      />
    </Dialog>
  );
}
