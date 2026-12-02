"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Panel } from "@/core/ui/panel";
import { Person } from "@/core/ui/person";
import { CapacityBar } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import { ProposalForm } from "@/features/proposals/presentation/proposal-form";
import { ProposalList } from "@/features/proposals/presentation/proposal-list";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";
import { formatDateTime } from "@/lib/utils/date";
import type { CoordinatorDirectoryItem } from "../domain/user";

export interface CoordinatorDirectoryProps {
  initialCoordinators: CoordinatorDirectoryItem[];
  proposals: ProposalView[];
  hasStudentProfile: boolean;
}

interface CapacityChangedPayload {
  coordinatorId?: unknown;
  quota?: unknown;
  acceptedCount?: unknown;
  remainingCapacity?: unknown;
}

export function CoordinatorDirectory({
  initialCoordinators,
  proposals,
  hasStudentProfile,
}: CoordinatorDirectoryProps) {
  const router = useRouter();
  const [overrides, setOverrides] = useState<
    Record<
      string,
      { quota: number; acceptedCount: number; remainingCapacity: number }
    >
  >({});
  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [targetCoordinator, setTargetCoordinator] =
    useState<CoordinatorDirectoryItem | null>(null);
  const [revising, setRevising] = useState<ProposalView | null>(null);

  const coordinators = useMemo(
    () =>
      initialCoordinators.map((item) => {
        const override = overrides[item.id];
        return override ? { ...item, ...override } : item;
      }),
    [initialCoordinators, overrides],
  );

  const coordinatorIdsKey = useMemo(
    () =>
      initialCoordinators
        .map((c) => c.id)
        .sort()
        .join(","),
    [initialCoordinators],
  );

  useEffect(() => {
    if (!coordinatorIdsKey) {
      return;
    }
    const url = process.env.NEXT_PUBLIC_EVENTS_URL;
    const connection = url
      ? io(url, { withCredentials: true })
      : io({ withCredentials: true });
    const ids = coordinatorIdsKey.split(",");

    const subscribeAll = () => {
      for (const id of ids) {
        connection.emit("subscribe", EVENT_CHANNELS.coordinator(id));
      }
    };

    const handleCapacity = (raw: unknown) => {
      if (!raw || typeof raw !== "object") {
        return;
      }
      const payload = raw as CapacityChangedPayload;
      if (
        typeof payload.coordinatorId !== "string" ||
        typeof payload.quota !== "number" ||
        typeof payload.acceptedCount !== "number"
      ) {
        return;
      }
      const remaining =
        typeof payload.remainingCapacity === "number"
          ? payload.remainingCapacity
          : Math.max(0, payload.quota - payload.acceptedCount);
      const coordinatorId = payload.coordinatorId;
      const quota = payload.quota;
      const acceptedCount = payload.acceptedCount;
      setOverrides((current) => ({
        ...current,
        [coordinatorId]: {
          quota,
          acceptedCount,
          remainingCapacity: remaining,
        },
      }));
    };

    connection.on("connect", subscribeAll);
    connection.on(REALTIME_EVENTS.CAPACITY_CHANGED, handleCapacity);
    if (connection.connected) {
      subscribeAll();
    }

    return () => {
      connection.off("connect", subscribeAll);
      connection.off(REALTIME_EVENTS.CAPACITY_CHANGED, handleCapacity);
      for (const id of ids) {
        connection.emit("unsubscribe", EVENT_CHANNELS.coordinator(id));
      }
      connection.disconnect();
    };
  }, [coordinatorIdsKey]);

  const activeProposal = useMemo(
    () =>
      proposals.find(
        (proposal) =>
          proposal.state === "SUBMITTED" ||
          proposal.state === "CHANGES_REQUESTED" ||
          proposal.state === "APPROVED",
      ) ?? null,
    [proposals],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return coordinators.filter((coordinator) => {
      if (openOnly && coordinator.remainingCapacity <= 0) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        coordinator.name.toLowerCase().includes(q) ||
        coordinator.researchAreas.toLowerCase().includes(q)
      );
    });
  }, [coordinators, query, openOnly]);

  const openCount = coordinators.filter((c) => c.remainingCapacity > 0).length;

  return (
    <div className="workspace">
      <div className="workspace__main">
        {!hasStudentProfile && (
          <section className="card">
            <div className="split">
              <div>
                <h2 className="section__label">Complete student onboarding</h2>
                <p className="muted">
                  Set your study group before submitting a thesis proposal.
                </p>
              </div>
              <Link className="btn btn--primary btn--sm" href="/onboarding">
                Set study group
              </Link>
            </div>
          </section>
        )}

        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Supervisors</h2>
            <span className="section__count">{filtered.length} shown</span>
          </div>

          <div className="split">
            <div className="search" role="search">
              <label className="sr-only" htmlFor="coordinator-search">
                Filter coordinators by name or research area
              </label>
              <input
                id="coordinator-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter by name or research area..."
                autoComplete="off"
              />
            </div>

            <div className="cluster">
              <Button
                size="sm"
                variant={openOnly ? "primary" : "outline"}
                aria-pressed={openOnly}
                onClick={() => setOpenOnly((prev) => !prev)}
              >
                Open capacity only
              </Button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No coordinators match your filter"
              text="Try another research area keyword or disable the open-capacity filter."
            />
          ) : (
            <div className="directory">
              {filtered.map((coordinator) => {
                const isMine = activeProposal?.coordinatorId === coordinator.id;
                const isFull = coordinator.remainingCapacity <= 0;
                const disabled =
                  !hasStudentProfile || Boolean(activeProposal) || isFull;
                const label = isMine
                  ? "Requested"
                  : isFull
                    ? "Full"
                    : "Propose topic";

                return (
                  <article key={coordinator.id} className="directory__item">
                    <div className="directory__main">
                      <Person
                        name={coordinator.name}
                        sub={coordinator.researchAreas}
                      />
                      <div className="directory__capacity">
                        <CapacityBar
                          used={coordinator.acceptedCount}
                          max={coordinator.quota}
                        />
                      </div>
                    </div>
                    <div className="directory__side">
                      <span className="directory__count num">
                        {coordinator.remainingCapacity} available of{" "}
                        {coordinator.quota}
                      </span>
                      <Button
                        variant={disabled ? undefined : "primary"}
                        disabled={disabled}
                        onClick={() => setTargetCoordinator(coordinator)}
                      >
                        {label}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {proposals.length > 0 && (
          <section className="card">
            <div className="section__head">
              <h2 className="section__label">Proposal history</h2>
              <span className="section__count">{proposals.length} total</span>
            </div>
            <ProposalList
              proposals={proposals}
              perspective="student"
              renderActions={(proposal) =>
                proposal.state === "CHANGES_REQUESTED" ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setRevising(proposal)}
                  >
                    Revise
                  </Button>
                ) : null
              }
            />
          </section>
        )}
      </div>

      <aside className="workspace__rail">
        <Panel
          id="directory-status"
          title={activeProposal ? "Your proposal" : "Availability"}
        >
          {activeProposal ? (
            <div className="stack">
              <div className="kv">
                <div className="kv__row">
                  <span className="kv__key">Status</span>
                  <span className="kv__value">
                    <StatusBadge
                      status={proposalStateToBadge(activeProposal.state)}
                    />
                  </span>
                </div>
                <div className="kv__row">
                  <span className="kv__key">Title</span>
                  <span className="kv__value">{activeProposal.title}</span>
                </div>
                <div className="kv__row">
                  <span className="kv__key">Coordinator</span>
                  <span className="kv__value">
                    {activeProposal.coordinatorName}
                  </span>
                </div>
                <div className="kv__row">
                  <span className="kv__key">Revision</span>
                  <span className="kv__value num">
                    #{activeProposal.revision}
                  </span>
                </div>
                <div className="kv__row">
                  <span className="kv__key">Technologies</span>
                  <span className="kv__value">
                    {activeProposal.technologies}
                  </span>
                </div>
                <div className="kv__row">
                  <span className="kv__key">Updated</span>
                  <span className="kv__value">
                    {formatDateTime(activeProposal.updatedAt)}
                  </span>
                </div>
              </div>

              {activeProposal.lastDecision?.reason && (
                <p className="muted">
                  Coordinator feedback: {activeProposal.lastDecision.reason}
                </p>
              )}

              {activeProposal.state === "CHANGES_REQUESTED" && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setRevising(activeProposal)}
                >
                  Revise proposal
                </Button>
              )}

              {activeProposal.state === "APPROVED" && (
                <Link className="btn btn--primary btn--sm" href="/supervision">
                  Open my thesis
                </Link>
              )}
            </div>
          ) : (
            <div className="figure">
              <span className="figure__value">{openCount}</span>
              <span className="muted-block">Coordinators with open places</span>
            </div>
          )}
        </Panel>
      </aside>

      <Dialog
        open={targetCoordinator !== null}
        onClose={() => setTargetCoordinator(null)}
        title="Submit thesis topic proposal"
      >
        {targetCoordinator && (
          <ProposalForm
            mode="create"
            coordinatorId={targetCoordinator.id}
            coordinatorName={targetCoordinator.name}
            onCancel={() => setTargetCoordinator(null)}
            onSuccess={() => {
              setTargetCoordinator(null);
              router.refresh();
            }}
          />
        )}
      </Dialog>

      <Dialog
        open={revising !== null}
        onClose={() => setRevising(null)}
        title="Revise thesis topic proposal"
      >
        {revising && (
          <ProposalForm
            mode="revise"
            proposalId={revising.id}
            coordinatorName={revising.coordinatorName}
            initialValues={{
              title: revising.title,
              description: revising.description,
              objectives: revising.objectives,
              technologies: revising.technologies,
            }}
            onCancel={() => setRevising(null)}
            onSuccess={() => {
              setRevising(null);
              router.refresh();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}
