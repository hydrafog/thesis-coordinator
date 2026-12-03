"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { DateChip } from "@/core/ui/date-chip";
import { Dialog, DialogActions } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Metric } from "@/core/ui/metric";
import { Panel } from "@/core/ui/panel";
import { PlacesMeter } from "@/core/ui/progress";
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
import { DecisionPanel } from "@/features/proposals/presentation/decision-panel";
import { formatDateTime } from "@/lib/utils/date";
import { dispatchRemindersAction } from "../actions";
import type { SupervisedThesisOption } from "../domain/assignment";
import type { MilestoneView } from "../domain/milestone";
import { DeadlineForm } from "./deadline-form";
import { MilestoneList } from "./milestone-list";

export interface StudentTableProps {
  proposals: ProposalView[];
  milestones: MilestoneView[];
  supervisedTheses: SupervisedThesisOption[];
  quota: number;
  acceptedCount: number;
}

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "SUBMITTED", label: "Submitted" },
  { key: "APPROVED", label: "Supervised" },
  { key: "CHANGES_REQUESTED", label: "Changes requested" },
  { key: "REJECTED", label: "Rejected" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

const ACTIVITY_LABELS: Record<string, string> = {
  SUBMITTED: "submitted a topic",
  APPROVED: "topic approved",
  CHANGES_REQUESTED: "changes requested",
  REJECTED: "topic rejected",
  DRAFT: "draft proposal",
};

function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function StudentTable({
  proposals,
  milestones,
  supervisedTheses,
  quota,
  acceptedCount,
}: StudentTableProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [query, setQuery] = useState("");
  const [selectedProposal, setSelectedProposal] = useState<ProposalView | null>(
    null,
  );
  const [addOpen, setAddOpen] = useState(false);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const awaitingCount = proposals.filter(
    (p) => p.state === "SUBMITTED" || p.state === "CHANGES_REQUESTED",
  ).length;
  const openPlaces = Math.max(0, quota - acceptedCount);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return proposals.filter((proposal) => {
      if (filter !== "ALL" && proposal.state !== filter) {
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

  const upcomingMilestones = useMemo(
    () => milestones.filter((m) => m.state === "PENDING").slice(0, 5),
    [milestones],
  );

  function handleDispatchReminders() {
    setReminderStatus(null);
    startTransition(async () => {
      const result = await dispatchRemindersAction();
      if (!result.success) {
        setReminderStatus(result.error);
        return;
      }
      setReminderStatus(
        `Scanned ${result.scanned} due milestone(s): sent ${result.sent}, skipped ${result.skipped}.`,
      );
    });
  }

  return (
    <div className="stack">
      <div className="tabs" role="group" aria-label="Filter students">
        {FILTERS.map((entry) => (
          <button
            key={entry.key}
            className="tab"
            type="button"
            aria-pressed={filter === entry.key}
            onClick={() => setFilter(entry.key)}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="workspace">
        <div className="workspace__main">
          <section className="card">
            <div className="metrics">
              <Metric label="Awaiting decision" value={awaitingCount} />
              <Metric
                label="Supervised"
                value={acceptedCount}
                unit={`of ${quota}`}
                meter={<PlacesMeter used={acceptedCount} max={quota} />}
              />
              <Metric label="Open places" value={openPlaces} />
            </div>

            <div className="split">
              <div className="section__head">
                <h2 className="section__label">Students</h2>
                <span className="section__count">
                  {visible.length}{" "}
                  {visible.length === 1 ? "student" : "students"}
                </span>
              </div>

              <div className="search" role="search">
                <label className="sr-only" htmlFor="students-search">
                  Search students or topics
                </label>
                <input
                  id="students-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by student, group, or topic..."
                  autoComplete="off"
                />
              </div>
            </div>

            {visible.length === 0 ? (
              <EmptyState
                title="No students match this filter"
                text="Select another filter tab or clear the search query."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Student</TableHead>
                    <TableHead scope="col">Topic</TableHead>
                    <TableHead scope="col">Status</TableHead>
                    <TableHead scope="col" numeric>
                      Milestones
                    </TableHead>
                    <TableHead scope="col">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((proposal) => {
                    const progress =
                      proposal.state === "APPROVED" &&
                      proposal.milestoneTotal > 0
                        ? `${proposal.milestoneCompleted} of ${proposal.milestoneTotal}`
                        : "—";

                    return (
                      <TableRow key={proposal.id}>
                        <TableCell>
                          <div>
                            <strong>{proposal.studentName}</strong>
                            <div className="muted">{proposal.studyGroup}</div>
                          </div>
                        </TableCell>
                        <TableCell className="table__topic">
                          <button
                            type="button"
                            className="table__topic-btn"
                            title="Inspect thesis proposal details"
                            onClick={() => setSelectedProposal(proposal)}
                          >
                            {proposal.title}
                          </button>
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            status={proposalStateToBadge(proposal.state)}
                          />
                        </TableCell>
                        <TableCell numeric>{progress}</TableCell>
                        <TableCell>
                          <div className="table__actions">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedProposal(proposal)}
                            >
                              Details
                            </Button>
                            {proposal.state === "SUBMITTED" ||
                            proposal.state === "CHANGES_REQUESTED" ? (
                              <DecisionPanel
                                proposal={proposal}
                                onDecided={() => router.refresh()}
                              />
                            ) : proposal.state === "APPROVED" ? (
                              <>
                                <Link
                                  className="btn btn--primary btn--sm"
                                  href={`/review?thesisId=${proposal.thesisId}`}
                                >
                                  Read drafts
                                </Link>
                                <Link
                                  className="btn btn--ghost btn--sm"
                                  href="/coordinator/messages"
                                >
                                  Chat
                                </Link>
                              </>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </section>

          <section className="card">
            <div className="section__head">
              <div>
                <h2 className="section__label">Milestones</h2>
                <span className="section__count">
                  {milestones.length} scheduled
                </span>
              </div>
              <div className="cluster">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  icon={<Icon name="notification-line" small />}
                  onClick={handleDispatchReminders}
                >
                  {isPending ? "Sending..." : "Send due reminders"}
                </Button>
                {supervisedTheses.length > 0 && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Icon name="add-line" small />}
                    onClick={() => setAddOpen(true)}
                  >
                    Add milestone
                  </Button>
                )}
              </div>
            </div>

            {reminderStatus && (
              <p role="status" className="muted">
                {reminderStatus}
              </p>
            )}

            <MilestoneList
              milestones={milestones}
              canToggle
              canDelete
              showStudent
            />
          </section>
        </div>

        <aside className="workspace__rail">
          <Panel id="student-activity" title="Activity">
            {proposals.length === 0 ? (
              <p className="muted-block">No student activity yet.</p>
            ) : (
              <div className="activity">
                {proposals.slice(0, 4).map((proposal) => (
                  <div key={proposal.id} className="activity__item">
                    <span className="activity__text">
                      <strong>{proposal.studentName}</strong>,{" "}
                      {ACTIVITY_LABELS[proposal.state] ??
                        proposal.state.toLowerCase()}
                    </span>
                    <span className="activity__time">
                      {formatDateTime(proposal.updatedAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel id="student-deadlines" title="Deadlines">
            {upcomingMilestones.length === 0 ? (
              <p className="muted-block">
                Milestones appear here once a student is supervised.
              </p>
            ) : (
              <div className="records">
                {upcomingMilestones.map((item) => (
                  <div key={item.id} className="record record--dated">
                    <div className="record__main">
                      <span className="person__name">{item.title}</span>
                      <span className="person__sub">{item.studentName}</span>
                    </div>
                    <DateChip date={item.dueAt} />
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </aside>
      </div>

      <Dialog
        open={selectedProposal !== null}
        onClose={() => setSelectedProposal(null)}
        title={selectedProposal?.title ?? "Thesis proposal"}
      >
        {selectedProposal && (
          <div className="form-grid">
            <dl className="kv">
              <div className="kv__row">
                <dt className="kv__key">Student</dt>
                <dd className="kv__value">
                  {selectedProposal.studentName} (Group{" "}
                  {selectedProposal.studyGroup})
                </dd>
              </div>
              <div className="kv__row">
                <dt className="kv__key">Status</dt>
                <dd className="kv__value">
                  <StatusBadge
                    status={proposalStateToBadge(selectedProposal.state)}
                  />
                </dd>
              </div>
              <div className="kv__row">
                <dt className="kv__key">Description</dt>
                <dd className="kv__value">{selectedProposal.description}</dd>
              </div>
              <div className="kv__row">
                <dt className="kv__key">Objectives</dt>
                <dd className="kv__value">{selectedProposal.objectives}</dd>
              </div>
              <div className="kv__row">
                <dt className="kv__key">Technologies</dt>
                <dd className="kv__value">
                  <div className="chips">
                    {splitTags(selectedProposal.technologies).map((tech) => (
                      <StatusBadge key={tech} status="draft" label={tech} />
                    ))}
                  </div>
                </dd>
              </div>
              <div className="kv__row">
                <dt className="kv__key">Revision</dt>
                <dd className="kv__value num">
                  #{selectedProposal.revision} (updated{" "}
                  {formatDateTime(selectedProposal.updatedAt)})
                </dd>
              </div>
              {selectedProposal.lastDecision?.reason && (
                <div className="kv__row">
                  <dt className="kv__key">Last decision note</dt>
                  <dd className="kv__value">
                    {selectedProposal.lastDecision.reason}
                  </dd>
                </div>
              )}
            </dl>

            <DialogActions>
              {selectedProposal.state === "APPROVED" ? (
                <>
                  <Link
                    className="btn btn--outline btn--sm"
                    href="/coordinator/messages"
                    onClick={() => setSelectedProposal(null)}
                  >
                    Open chat
                  </Link>
                  <Link
                    className="btn btn--primary btn--sm"
                    href={`/review?thesisId=${selectedProposal.thesisId}`}
                    onClick={() => setSelectedProposal(null)}
                  >
                    Read drafts &amp; review
                  </Link>
                </>
              ) : selectedProposal.state === "SUBMITTED" ||
                selectedProposal.state === "CHANGES_REQUESTED" ? (
                <DecisionPanel
                  proposal={selectedProposal}
                  compact={false}
                  onDecided={() => {
                    setSelectedProposal(null);
                    router.refresh();
                  }}
                />
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setSelectedProposal(null)}
                >
                  Close
                </Button>
              )}
            </DialogActions>
          </div>
        )}
      </Dialog>

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Schedule supervision milestone"
      >
        <DeadlineForm
          theses={supervisedTheses}
          onCancel={() => setAddOpen(false)}
          onSuccess={() => {
            setAddOpen(false);
            router.refresh();
          }}
        />
      </Dialog>
    </div>
  );
}
