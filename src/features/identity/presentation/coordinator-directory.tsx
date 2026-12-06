"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EVENT_CHANNELS, REALTIME_EVENTS } from "@/core/events/channels";
import { useChannel } from "@/core/events/client";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { Person } from "@/core/ui/person";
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
import { ProposalForm } from "@/features/proposals/presentation/proposal-form";
import { ProposalList } from "@/features/proposals/presentation/proposal-list";
import type { CoordinatorDirectoryItem } from "../domain/user";

export interface CoordinatorDirectoryProps {
  initialCoordinators: CoordinatorDirectoryItem[];
  proposals: ProposalView[];
  hasStudentProfile: boolean;
}

interface CapacityOverride {
  quota: number;
  acceptedCount: number;
  remainingCapacity: number;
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
      const payload = raw as Record<string, unknown>;
      if (
        payload["coordinatorId"] !== coordinatorId ||
        typeof payload["quota"] !== "number" ||
        typeof payload["acceptedCount"] !== "number"
      ) {
        return;
      }
      const quota = payload["quota"];
      const acceptedCount = payload["acceptedCount"];
      const remaining =
        typeof payload["remainingCapacity"] === "number"
          ? payload["remainingCapacity"]
          : Math.max(0, quota - acceptedCount);
      onCapacityChanged(coordinatorId, {
        quota,
        acceptedCount,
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
  const [openOnly, setOpenOnly] = useState(false);
  const [targetCoordinator, setTargetCoordinator] =
    useState<CoordinatorDirectoryItem | null>(null);
  const [revising, setRevising] = useState<ProposalView | null>(null);

  const handleCapacityChanged = useCallback(
    (coordinatorId: string, override: CapacityOverride) => {
      setOverrides((current) => ({ ...current, [coordinatorId]: override }));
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

  const activeProposal = useMemo(
    () =>
      proposals.find(
        (p) =>
          p.state === "APPROVED" ||
          p.state === "SUBMITTED" ||
          p.state === "CHANGES_REQUESTED",
      ) ?? null,
    [proposals],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return coordinators.filter((item) => {
      if (openOnly && item.remainingCapacity <= 0) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(q) ||
        item.researchAreas.toLowerCase().includes(q)
      );
    });
  }, [coordinators, query, openOnly]);

  return (
    <div className="stack">
      {initialCoordinators.map((item) => (
        <CoordinatorCapacitySubscription
          key={item.id}
          coordinatorId={item.id}
          onCapacityChanged={handleCapacityChanged}
        />
      ))}

      {!hasStudentProfile ? (
        <div className="banner">
          <div className="split" style={{ width: "100%" }}>
            <span>
              Add your study group in Profile &amp; settings before sending a
              topic proposal.
            </span>
            <Link className="btn btn--primary btn--sm" href="/onboarding">
              Complete profile
            </Link>
          </div>
        </div>
      ) : null}

      <div className="toolbar">
        <div className="cluster">
          <span className="mono muted">
            {filtered.length} {filtered.length === 1 ? "advisor" : "advisors"}
          </span>
          <button
            className="tab"
            type="button"
            aria-pressed={openOnly}
            onClick={() => setOpenOnly((prev) => !prev)}
          >
            Open spots only
          </button>
        </div>

        <label className="search-field" htmlFor="advisors-search">
          <span className="sr-only">Search advisors</span>
          <Icon name="search-line" small />
          <input
            className="input"
            id="advisors-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name or research area"
          />
        </label>
      </div>

      {coordinators.length === 0 ? (
        <section className="card">
          <EmptyState
            title="No advisors listed yet"
            text="Available thesis advisors appear here once published."
          />
        </section>
      ) : filtered.length === 0 ? (
        <section className="card">
          <EmptyState
            title="No matching advisors"
            text="Try a different name, research topic, or clear the open-spots filter."
          />
        </section>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Advisor</TableHead>
              <TableHead>Research areas</TableHead>
              <TableHead>Availability</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((coordinator) => {
              const isMine =
                activeProposal?.coordinatorId === coordinator.id &&
                activeProposal.state === "APPROVED";
              return (
                <TableRow key={coordinator.id}>
                  <TableCell>
                    <Person
                      name={coordinator.name}
                      sub={coordinator.email}
                      size="sm"
                    />
                  </TableCell>
                  <TableCell>
                    {coordinator.researchAreas || "General computer science"}
                  </TableCell>
                  <TableCell className="mono">
                    {coordinator.remainingCapacity} open (
                    {coordinator.acceptedCount} of {coordinator.quota})
                  </TableCell>
                  <TableCell>
                    {isMine ? (
                      <StatusBadge status="approved" />
                    ) : coordinator.remainingCapacity <= 0 ? (
                      <StatusBadge status="full" />
                    ) : activeProposal ? (
                      <span className="muted">Active proposal sent</span>
                    ) : (
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={!hasStudentProfile}
                        onClick={() => setTargetCoordinator(coordinator)}
                      >
                        Propose topic
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {proposals.length > 0 ? (
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Your topic proposals</h2>
            <span className="section__count">{proposals.length}</span>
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
                  Revise proposal
                </Button>
              ) : null
            }
          />
        </section>
      ) : null}

      <Dialog
        open={targetCoordinator !== null}
        onClose={() => setTargetCoordinator(null)}
        title={
          targetCoordinator
            ? `Propose topic to ${targetCoordinator.name}`
            : "Propose topic"
        }
      >
        {targetCoordinator ? (
          <ProposalForm
            mode="create"
            coordinatorId={targetCoordinator.id}
            coordinatorName={targetCoordinator.name}
            onSuccess={() => {
              setTargetCoordinator(null);
              showToast({ message: "Topic proposal sent.", tone: "success" });
              router.refresh();
            }}
            onCancel={() => setTargetCoordinator(null)}
          />
        ) : null}
      </Dialog>

      <Dialog
        open={revising !== null}
        onClose={() => setRevising(null)}
        title="Revise topic proposal"
      >
        {revising ? (
          <ProposalForm
            mode="revise"
            proposalId={revising.id}
            initialValues={{
              title: revising.title,
              description: revising.description,
              objectives: revising.objectives,
              technologies: revising.technologies,
            }}
            onSuccess={() => {
              setRevising(null);
              showToast({
                message: "Revised proposal resubmitted.",
                tone: "success",
              });
              router.refresh();
            }}
            onCancel={() => setRevising(null)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
