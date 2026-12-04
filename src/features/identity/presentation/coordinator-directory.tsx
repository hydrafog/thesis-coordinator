"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { useChannel } from "@/core/events/client";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Panel } from "@/core/ui/panel";
import { Person } from "@/core/ui/person";
import { CapacityBar } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import { useToast } from "@/core/ui/toast";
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

interface CapacityOverride {
  quota: number;
  acceptedCount: number;
  remainingCapacity: number;
}

function parseResearchAreas(raw: string): string[] {
  return raw
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function CoordinatorCapacitySubscription({
  coordinatorId,
  onCapacityChanged,
}: {
  coordinatorId: string;
  onCapacityChanged: (id: string, override: CapacityOverride) => void;
}) {
  const handleCapacity = useCallback(
    (raw: unknown) => {
      if (!raw || typeof raw !== "object") {
        return;
      }
      const payload = raw as CapacityChangedPayload;
      if (
        payload.coordinatorId !== coordinatorId ||
        typeof payload.quota !== "number" ||
        typeof payload.acceptedCount !== "number"
      ) {
        return;
      }
      const remaining =
        typeof payload.remainingCapacity === "number"
          ? payload.remainingCapacity
          : Math.max(0, payload.quota - payload.acceptedCount);
      onCapacityChanged(coordinatorId, {
        quota: payload.quota,
        acceptedCount: payload.acceptedCount,
        remainingCapacity: remaining,
      });
    },
    [coordinatorId, onCapacityChanged],
  );

  useChannel(EVENT_CHANNELS.coordinator(coordinatorId), {
    [REALTIME_EVENTS.CAPACITY_CHANGED]: handleCapacity,
  });

  return null;
}

export function CoordinatorDirectory({
  initialCoordinators,
  proposals,
  hasStudentProfile,
}: CoordinatorDirectoryProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [overrides, setOverrides] = useState<Record<string, CapacityOverride>>(
    {},
  );
  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(true);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [targetCoordinator, setTargetCoordinator] =
    useState<CoordinatorDirectoryItem | null>(null);
  const [revising, setRevising] = useState<ProposalView | null>(null);

  const handleCapacityChanged = useCallback(
    (coordinatorId: string, override: CapacityOverride) => {
      setOverrides((current) => ({
        ...current,
        [coordinatorId]: override,
      }));
    },
    [],
  );

  const coordinators = useMemo(
    () =>
      initialCoordinators.map((item) => {
        const override = overrides[item.id];
        return override ? { ...item, ...override } : item;
      }),
    [initialCoordinators, overrides],
  );

  const researchAreas = useMemo(() => {
    const seen = new Map<string, string>();
    for (const coordinator of coordinators) {
      for (const area of parseResearchAreas(coordinator.researchAreas)) {
        const key = area.toLowerCase();
        if (!seen.has(key)) {
          seen.set(key, area);
        }
      }
    }
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  }, [coordinators]);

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
    const areaKey = selectedArea?.toLowerCase() ?? null;
    return coordinators.filter((coordinator) => {
      if (openOnly && coordinator.remainingCapacity <= 0) {
        return false;
      }
      if (areaKey) {
        const matchesArea = parseResearchAreas(coordinator.researchAreas).some(
          (area) => area.toLowerCase() === areaKey,
        );
        if (!matchesArea) {
          return false;
        }
      }
      if (!q) {
        return true;
      }
      return (
        coordinator.name.toLowerCase().includes(q) ||
        coordinator.researchAreas.toLowerCase().includes(q)
      );
    });
  }, [coordinators, query, openOnly, selectedArea]);

  const openCount = coordinators.filter((c) => c.remainingCapacity > 0).length;
  const hasActiveFilters = openOnly || selectedArea !== null || query !== "";

  const proposalSection =
    proposals.length > 0 ? (
      <section className="card">
        <div className="section__head">
          <h2 className="section__label">
            {activeProposal ? "Proposal" : "Proposal history"}
          </h2>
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
                Revise Proposal
              </Button>
            ) : null
          }
        />
      </section>
    ) : null;

  const directoryControlsAndList = (
    <div className="stack">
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
            Open places only
          </Button>
        </div>
      </div>

      {researchAreas.length > 0 && (
        <div className="tabs" role="group" aria-label="Filter by research area">
          <button
            type="button"
            className="tab"
            aria-pressed={selectedArea === null}
            onClick={() => setSelectedArea(null)}
          >
            All areas
          </button>
          {researchAreas.map((area) => (
            <button
              key={area}
              type="button"
              className="tab"
              aria-pressed={selectedArea === area}
              onClick={() =>
                setSelectedArea((current) => (current === area ? null : area))
              }
            >
              {area}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No coordinators match your filter"
          text="Try another research area or disable the open-places filter."
          action={
            hasActiveFilters ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setSelectedArea(null);
                  setOpenOnly(false);
                }}
              >
                Show all coordinators
              </Button>
            ) : undefined
          }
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
            const disabledReason = !hasStudentProfile
              ? "Complete your study group on Profile first"
              : isFull
                ? "No places remaining"
                : Boolean(activeProposal) && !isMine
                  ? "You already have an active proposal"
                  : null;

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
                  <div className="directory__action">
                    <Button
                      variant={
                        !disabled ? "primary" : isMine ? "secondary" : "outline"
                      }
                      disabled={disabled}
                      onClick={() => setTargetCoordinator(coordinator)}
                    >
                      {label}
                    </Button>
                    {disabled && disabledReason && (
                      <span className="muted">{disabledReason}</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="workspace">
      {initialCoordinators.map((coordinator) => (
        <CoordinatorCapacitySubscription
          key={coordinator.id}
          coordinatorId={coordinator.id}
          onCapacityChanged={handleCapacityChanged}
        />
      ))}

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

        {activeProposal ? (
          <>
            {proposalSection}
            <Panel
              id="browse-coordinators"
              title="Available coordinators"
              defaultCollapsed
            >
              {directoryControlsAndList}
            </Panel>
          </>
        ) : (
          <>
            <section className="card">
              <div className="section__head">
                <h2 className="section__label">Available coordinators</h2>
                <span className="section__count">{filtered.length} shown</span>
              </div>
              {directoryControlsAndList}
            </section>
            {proposalSection}
          </>
        )}
      </div>

      <aside className="workspace__rail">
        <Panel
          id="directory-status"
          title={activeProposal ? "Proposal" : "Availability"}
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
              showToast({ message: "Proposal submitted", tone: "success" });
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
              showToast({ message: "Proposal revised", tone: "success" });
              router.refresh();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}
