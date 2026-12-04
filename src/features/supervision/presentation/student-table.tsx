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
import { useToast } from "@/core/ui/toast";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import { DecisionPanel } from "@/features/proposals/presentation/decision-panel";
import { formatDateTime } from "@/lib/utils/date";
import { dispatchRemindersAction } from "../actions";
import type { SupervisedThesisOption } from "../domain/assignment";
import {
  classifyMilestoneUrgency,
  type MilestoneView,
} from "../domain/milestone";
import { DeadlineForm } from "./deadline-form";
import { MilestoneList } from "./milestone-list";

export interface StudentTableProps {
  proposals: ProposalView[];
  milestones: MilestoneView[];
  supervisedTheses: SupervisedThesisOption[];
  quota: number;
  acceptedCount: number;
  latestDraftStates?: Record<string, string>;
}

type SectionTab = "pending" | "supervised" | "milestones";
type MilestoneFilter = "ALL" | "overdue" | "due-soon" | "upcoming";

const MILESTONE_FILTERS: ReadonlyArray<{
  key: MilestoneFilter;
  label: string;
}> = [
  { key: "ALL", label: "All" },
  { key: "overdue", label: "Overdue" },
  { key: "due-soon", label: "Due Soon" },
  { key: "upcoming", label: "Upcoming" },
];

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
  latestDraftStates,
}: StudentTableProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const pendingProposals = useMemo(
    () =>
      proposals.filter(
        (p) => p.state === "SUBMITTED" || p.state === "CHANGES_REQUESTED",
      ),
    [proposals],
  );

  const supervisedProposals = useMemo(
    () => proposals.filter((p) => p.state === "APPROVED"),
    [proposals],
  );

  const [activeTab, setActiveTab] = useState<SectionTab>(
    pendingProposals.length > 0 ? "pending" : "supervised",
  );
  const [query, setQuery] = useState("");
  const [milestoneFilter, setMilestoneFilter] =
    useState<MilestoneFilter>("ALL");
  const [selectedProposal, setSelectedProposal] = useState<ProposalView | null>(
    null,
  );
  const [addOpen, setAddOpen] = useState(false);
  const [defaultThesisId, setDefaultThesisId] = useState<string | undefined>(
    undefined,
  );
  const [isPending, startTransition] = useTransition();

  const awaitingCount = pendingProposals.length;
  const openPlaces = Math.max(0, quota - acceptedCount);

  const filteredPending = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pendingProposals;
    return pendingProposals.filter(
      (proposal) =>
        proposal.studentName.toLowerCase().includes(q) ||
        proposal.title.toLowerCase().includes(q) ||
        proposal.studyGroup.toLowerCase().includes(q),
    );
  }, [pendingProposals, query]);

  const filteredSupervised = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return supervisedProposals;
    return supervisedProposals.filter(
      (proposal) =>
        proposal.studentName.toLowerCase().includes(q) ||
        proposal.title.toLowerCase().includes(q) ||
        proposal.studyGroup.toLowerCase().includes(q),
    );
  }, [supervisedProposals, query]);

  const nextMilestoneByThesis = useMemo(() => {
    const map = new Map<string, MilestoneView>();
    const pending = milestones
      .filter((m) => m.state === "PENDING")
      .sort(
        (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
      );
    for (const item of pending) {
      if (!map.has(item.thesisId)) {
        map.set(item.thesisId, item);
      }
    }
    return map;
  }, [milestones]);

  const filteredMilestones = useMemo(() => {
    if (milestoneFilter === "ALL") return milestones;
    return milestones.filter(
      (m) => classifyMilestoneUrgency(m.dueAt, m.state) === milestoneFilter,
    );
  }, [milestones, milestoneFilter]);

  const upcomingMilestones = useMemo(
    () => milestones.filter((m) => m.state === "PENDING").slice(0, 5),
    [milestones],
  );

  function openDeadlineDialog(thesisId?: string) {
    setDefaultThesisId(thesisId);
    setAddOpen(true);
  }

  function handleDispatchReminders() {
    startTransition(async () => {
      const result = await dispatchRemindersAction();
      if (!result.success) {
        showToast({ tone: "error", message: result.error });
        return;
      }
      showToast({
        tone: "success",
        message: `Scanned ${result.scanned} due milestone(s): sent ${result.sent}, skipped ${result.skipped}.`,
      });
    });
  }

  return (
    <div className="stack">
      <div className="tabs" role="group" aria-label="Supervision sections">
        <button
          className="tab"
          type="button"
          aria-pressed={activeTab === "pending"}
          onClick={() => setActiveTab("pending")}
        >
          <span>Pending Proposals</span>{" "}
          <StatusBadge
            status={awaitingCount > 0 ? "submitted" : "pending"}
            label={String(awaitingCount)}
          />
        </button>
        <button
          className="tab"
          type="button"
          aria-pressed={activeTab === "supervised"}
          onClick={() => setActiveTab("supervised")}
        >
          <span>Supervised Students</span>{" "}
          <StatusBadge
            status="approved"
            label={String(supervisedProposals.length)}
          />
        </button>
        <button
          className="tab"
          type="button"
          aria-pressed={activeTab === "milestones"}
          onClick={() => setActiveTab("milestones")}
        >
          <span>All Milestones &amp; Reminders</span>{" "}
          <StatusBadge status="pending" label={String(milestones.length)} />
        </button>
      </div>

      <div className="workspace">
        <div className="workspace__main">
          {activeTab === "pending" && (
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
                  <h2 className="section__label">Pending proposals</h2>
                  <span className="section__count">
                    {filteredPending.length}{" "}
                    {filteredPending.length === 1 ? "proposal" : "proposals"}
                  </span>
                </div>

                <div className="search" role="search">
                  <label className="sr-only" htmlFor="pending-search">
                    Search pending proposals
                  </label>
                  <input
                    id="pending-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by student, group, or topic..."
                    autoComplete="off"
                  />
                </div>
              </div>

              {filteredPending.length === 0 ? (
                <EmptyState
                  title="No pending proposals"
                  text={
                    query.trim()
                      ? "Clear the search query to see all pending proposals."
                      : "New student topic proposals awaiting your decision will appear here."
                  }
                />
              ) : (
                <div className="records">
                  {filteredPending.map((proposal) => (
                    <article key={proposal.id} className="review">
                      <div className="review__head">
                        <div className="person__copy">
                          <button
                            type="button"
                            className="table__topic-btn"
                            title="Inspect thesis proposal details"
                            onClick={() => setSelectedProposal(proposal)}
                          >
                            {proposal.title}
                          </button>
                          <span className="person__sub">
                            {proposal.studentName} · Group {proposal.studyGroup}{" "}
                            · Revision #{proposal.revision} · Updated{" "}
                            {formatDateTime(proposal.updatedAt)}
                          </span>
                        </div>
                        <div className="record__end">
                          <StatusBadge
                            status={proposalStateToBadge(proposal.state)}
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedProposal(proposal)}
                          >
                            Details
                          </Button>
                        </div>
                      </div>

                      {proposal.lastDecision?.reason && (
                        <p className="feedback feedback--info">
                          Previous note (rev #{proposal.lastDecision.revision}):{" "}
                          {proposal.lastDecision.reason}
                        </p>
                      )}

                      <div className="cluster">
                        <DecisionPanel
                          proposal={proposal}
                          compact={false}
                          onDecided={() => {
                            showToast({
                              tone: "success",
                              message: "Proposal decision saved.",
                            });
                            router.refresh();
                          }}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "supervised" && (
            <section className="card">
              <div className="split">
                <div className="section__head">
                  <h2 className="section__label">Supervised students</h2>
                  <span className="section__count">
                    {filteredSupervised.length}{" "}
                    {filteredSupervised.length === 1 ? "student" : "students"}
                  </span>
                </div>

                <div className="search" role="search">
                  <label className="sr-only" htmlFor="supervised-search">
                    Search supervised students
                  </label>
                  <input
                    id="supervised-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by student, group, or topic..."
                    autoComplete="off"
                  />
                </div>
              </div>

              {filteredSupervised.length === 0 ? (
                <EmptyState
                  title="No supervised students"
                  text={
                    query.trim()
                      ? "Clear the search query to see all supervised students."
                      : "Approve a pending proposal to start supervising a student."
                  }
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">Student</TableHead>
                      <TableHead scope="col">Thesis Title</TableHead>
                      <TableHead scope="col">Status</TableHead>
                      {latestDraftStates && (
                        <TableHead scope="col">Latest Draft</TableHead>
                      )}
                      <TableHead scope="col">Next Milestone</TableHead>
                      <TableHead scope="col">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSupervised.map((proposal) => {
                      const nextMilestone = nextMilestoneByThesis.get(
                        proposal.thesisId,
                      );
                      const draftState =
                        latestDraftStates?.[proposal.thesisId] ?? null;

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
                              label="Supervised"
                            />
                          </TableCell>
                          {latestDraftStates && (
                            <TableCell>
                              {draftState ? (
                                <StatusBadge status={draftState} />
                              ) : (
                                <span className="muted">No drafts</span>
                              )}
                            </TableCell>
                          )}
                          <TableCell>
                            {nextMilestone ? (
                              <div className="cluster">
                                <DateChip date={nextMilestone.dueAt} />
                                <span className="muted">
                                  {nextMilestone.title}
                                </span>
                              </div>
                            ) : proposal.milestoneTotal > 0 ? (
                              <span className="muted">
                                {proposal.milestoneCompleted}/
                                {proposal.milestoneTotal} done
                              </span>
                            ) : (
                              <span className="muted">None scheduled</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="table__actions">
                              <Link
                                className="btn btn--primary btn--sm"
                                href={`/review?thesisId=${proposal.thesisId}`}
                              >
                                Review
                              </Link>
                              <Link
                                className="btn btn--outline btn--sm"
                                href="/coordinator/messages"
                              >
                                Message
                              </Link>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  openDeadlineDialog(proposal.thesisId)
                                }
                              >
                                + Deadline
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </section>
          )}

          {activeTab === "milestones" && (
            <section className="card">
              <div className="section__head">
                <div>
                  <h2 className="section__label">
                    All milestones &amp; reminders
                  </h2>
                  <span className="section__count">
                    {filteredMilestones.length} of {milestones.length} scheduled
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
                    {isPending ? "Sending..." : "Send Due Reminders"}
                  </Button>
                  {supervisedTheses.length > 0 && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Icon name="add-line" small />}
                      onClick={() => openDeadlineDialog(undefined)}
                    >
                      + Add Milestone
                    </Button>
                  )}
                </div>
              </div>

              <div
                className="tabs"
                role="group"
                aria-label="Filter milestones by urgency"
              >
                {MILESTONE_FILTERS.map((entry) => (
                  <button
                    key={entry.key}
                    className="tab"
                    type="button"
                    aria-pressed={milestoneFilter === entry.key}
                    onClick={() => setMilestoneFilter(entry.key)}
                  >
                    {entry.label}
                  </button>
                ))}
              </div>

              <MilestoneList
                milestones={filteredMilestones}
                canToggle
                canDelete
                showStudent
              />
            </section>
          )}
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
                    showToast({
                      tone: "success",
                      message: "Proposal decision saved.",
                    });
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
          key={defaultThesisId ?? "all"}
          theses={supervisedTheses}
          defaultThesisId={defaultThesisId}
          onCancel={() => setAddOpen(false)}
          onSuccess={() => {
            setAddOpen(false);
            showToast({
              tone: "success",
              message: "Milestone scheduled.",
            });
            router.refresh();
          }}
        />
      </Dialog>
    </div>
  );
}
