"use client";

import { Button } from "@/core/ui/button";
import { EmptyState } from "@/core/ui/empty-state";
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
import type { CoordinatorDirectoryItem } from "../../domain/user";
import type { CoordinatorDirectoryState } from "./use-coordinator-directory";

interface AdvisorRowProps {
  coordinator: CoordinatorDirectoryItem;
  directory: CoordinatorDirectoryState;
  hasStudentProfile: boolean;
}

function AdvisorAction({
  coordinator,
  directory,
  hasStudentProfile,
}: AdvisorRowProps) {
  const { activeProposal, setTargetCoordinator } = directory;
  const isMine =
    activeProposal?.coordinatorId === coordinator.id &&
    activeProposal.state === "APPROVED";
  return isMine ? (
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
  );
}

function AdvisorRow(props: AdvisorRowProps) {
  const { coordinator } = props;
  return (
    <TableRow>
      <TableCell>
        <Person name={coordinator.name} sub={coordinator.email} size="sm" />
      </TableCell>
      <TableCell>
        {coordinator.researchAreas || "General computer science"}
      </TableCell>
      <TableCell className="mono">
        {coordinator.remainingCapacity} open ({coordinator.acceptedCount} of{" "}
        {coordinator.quota})
      </TableCell>
      <TableCell>
        <AdvisorAction {...props} />
      </TableCell>
    </TableRow>
  );
}

export function AdvisorResults({
  directory,
  hasStudentProfile,
}: {
  directory: CoordinatorDirectoryState;
  hasStudentProfile: boolean;
}) {
  if (directory.coordinators.length === 0) {
    return (
      <section className="card">
        <EmptyState
          title="No advisors listed yet"
          text="Available thesis advisors appear here once published."
        />
      </section>
    );
  }
  if (directory.filtered.length === 0) {
    return (
      <section className="card">
        <EmptyState
          title="No matching advisors"
          text="Try a different name, research topic, or clear the open-spots filter."
        />
      </section>
    );
  }
  return (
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
        {directory.filtered.map((coordinator) => (
          <AdvisorRow
            key={coordinator.id}
            coordinator={coordinator}
            directory={directory}
            hasStudentProfile={hasStudentProfile}
          />
        ))}
      </TableBody>
    </Table>
  );
}
