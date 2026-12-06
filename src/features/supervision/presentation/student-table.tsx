"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { useInspector } from "@/core/ui/inspector";
import { Person } from "@/core/ui/person";
import { BrailleBar } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/table";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import type { SupervisedThesisOption } from "../domain/assignment";
import type { MilestoneView } from "../domain/milestone";
import { DeadlineForm } from "./deadline-form";
import { MilestoneList } from "./milestone-list";
import { StudentDetailInspector } from "./student-detail-inspector";

export interface StudentTableProps {
  proposals: ProposalView[];
  milestones: MilestoneView[];
  supervisedTheses: SupervisedThesisOption[];
  quota: number;
  acceptedCount: number;
  initialTab?: "roster" | "feedback";
  initialProposalId?: string | null;
  feedbackContent?: React.ReactNode;
}

type RosterFilter = "needs-action" | "current" | "archive";

function matchesFilter(proposal: ProposalView, filter: RosterFilter): boolean {
  if (filter === "needs-action") {
    return (
      proposal.state === "SUBMITTED" || proposal.state === "CHANGES_REQUESTED"
    );
  }
  if (filter === "current") {
    return proposal.state === "APPROVED";
  }
  return proposal.state === "REJECTED";
}

export function StudentTable({
  proposals,
  milestones,
  supervisedTheses,
  quota,
  acceptedCount,
  initialTab = "roster",
  initialProposalId = null,
  feedbackContent,
}: StudentTableProps) {
  const router = useRouter();
  const { openInspector, closeInspector } = useInspector();
  const [filter, setFilter] = useState<RosterFilter>("needs-action");
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [defaultThesisId, setDefaultThesisId] = useState<string | undefined>(
    undefined,
  );

  const counts = useMemo(
    () => ({
      "needs-action": proposals.filter((p) => matchesFilter(p, "needs-action"))
        .length,
      current: proposals.filter((p) => matchesFilter(p, "current")).length,
      archive: proposals.filter((p) => matchesFilter(p, "archive")).length,
    }),
    [proposals],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return proposals.filter((proposal) => {
      if (!matchesFilter(proposal, filter)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        proposal.studentName.toLowerCase().includes(q) ||
        proposal.title.toLowerCase().includes(q) ||
        proposal.studyGroup.toLowerCase().includes(q)
      );
    });
  }, [proposals, filter, query]);

  const openProposalDetails = useMemo(
    () => (proposal: ProposalView) => {
      const studentMilestones = milestones.filter(
        (m) => m.thesisId === proposal.thesisId,
      );
      openInspector({
        id: `proposal:${proposal.id}`,
        title: proposal.title,
        subtitle: `${proposal.studentName}${proposal.studyGroup ? `, Group ${proposal.studyGroup}` : ""}`,
        body: (
          <StudentDetailInspector
            proposal={proposal}
            milestones={studentMilestones}
            onDecided={() => {
              closeInspector();
              router.refresh();
            }}
            onAddDeadline={(thesisId) => {
              setDefaultThesisId(thesisId);
              setAddOpen(true);
            }}
          />
        ),
      });
    },
    [milestones, openInspector, closeInspector, router],
  );

  useEffect(() => {
    if (!initialProposalId) {
      return;
    }
    const target = proposals.find((p) => p.id === initialProposalId);
    if (target) {
      openProposalDetails(target);
    }
  }, [initialProposalId, proposals, openProposalDetails]);

  const doneMilestones = milestones.filter(
    (m) => m.state === "COMPLETED",
  ).length;

  return (
    <div className="stack">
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

      {initialTab === "feedback" ? (
        <div className="stack">
          {feedbackContent}
          <section className="card">
            <div className="section__head">
              <h2 className="section__label">Student deadlines</h2>
              {supervisedTheses.length > 0 ? (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Icon name="add-line" small />}
                  onClick={() => {
                    setDefaultThesisId(undefined);
                    setAddOpen(true);
                  }}
                >
                  Add deadline
                </Button>
              ) : null}
            </div>
            {milestones.length > 0 ? (
              <div className="chapter-row">
                <div className="chapter-row__head">
                  <span className="chapter-row__title">
                    Completed deadlines
                  </span>
                  <span className="mono muted">
                    {doneMilestones} of {milestones.length}
                  </span>
                </div>
                <BrailleBar
                  label="Student deadlines completed"
                  value={doneMilestones}
                  max={milestones.length}
                />
              </div>
            ) : null}
            <MilestoneList
              milestones={milestones}
              canToggle
              canDelete
              showStudent
            />
          </section>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <div className="tabs" role="group" aria-label="Filter students">
              {(
                [
                  ["needs-action", `Needs action (${counts["needs-action"]})`],
                  ["current", `Current students (${counts.current})`],
                  ["archive", `Archive (${counts.archive})`],
                ] as const
              ).map(([key, label]) => (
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

          {proposals.length === 0 ? (
            <section className="card">
              <EmptyState
                title="No students yet"
                text="When students send thesis requests, they appear here."
              />
            </section>
          ) : visible.length === 0 ? (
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
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Topic</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Milestones</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((proposal) => {
                  const list = milestones.filter(
                    (m) => m.thesisId === proposal.thesisId,
                  );
                  const done = list.filter(
                    (m) => m.state === "COMPLETED",
                  ).length;
                  const progressText =
                    proposal.state === "APPROVED" && list.length > 0
                      ? `${done} of ${list.length}`
                      : "—";
                  return (
                    <TableRow key={proposal.id}>
                      <TableCell>
                        <Person
                          name={proposal.studentName}
                          sub={
                            proposal.studyGroup
                              ? `Group ${proposal.studyGroup}`
                              : undefined
                          }
                          size="sm"
                        />
                      </TableCell>
                      <TableCell>{proposal.title}</TableCell>
                      <TableCell>
                        <StatusBadge
                          status={proposalStateToBadge(proposal.state)}
                        />
                      </TableCell>
                      <TableCell className="mono">{progressText}</TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          icon={<Icon name="layout-rightbar-open-line" small />}
                          onClick={() => openProposalDetails(proposal)}
                        >
                          View details
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </>
      )}

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add student deadline"
      >
        <DeadlineForm
          theses={supervisedTheses}
          defaultThesisId={defaultThesisId}
          onSuccess={() => {
            setAddOpen(false);
            router.refresh();
          }}
          onCancel={() => setAddOpen(false)}
        />
      </Dialog>
    </div>
  );
}
