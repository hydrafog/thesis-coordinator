"use client";

import { Button } from "@/core/ui/button";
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
import { formatTimestamp, type AuditEventView } from "./data";

interface ReportsToolbarProps {
  searchQuery: string;
  actionFilter: string;
  actionTypes: string[];
  hasFilters: boolean;
  eventCount: number;
  onSearchChange: (value: string) => void;
  onActionChange: (value: string) => void;
  onClear: () => void;
}

export function ReportsToolbar({
  searchQuery,
  actionFilter,
  actionTypes,
  hasFilters,
  eventCount,
  onSearchChange,
  onActionChange,
  onClear,
}: ReportsToolbarProps) {
  return (
    <div className="toolbar">
      <div className="cluster">
        <select
          aria-label="Filter audit events by action type"
          className="select select--inline"
          value={actionFilter}
          onChange={(e) => onActionChange(e.target.value)}
        >
          <option value="ALL">All actions</option>
          {actionTypes.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>

        {hasFilters ? (
          <Button size="sm" variant="ghost" onClick={onClear}>
            Clear filters
          </Button>
        ) : null}

        <span className="mono muted">
          {eventCount} {eventCount === 1 ? "event" : "events"}
        </span>
      </div>

      <label className="search-field" htmlFor="audit-search">
        <span className="sr-only">
          Search audit events by actor, target, or details
        </span>
        <Icon name="search-line" small />
        <input
          id="audit-search"
          type="search"
          placeholder="Search actor, target, or details"
          className="input"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </label>
    </div>
  );
}

function AuditRow({ event }: { event: AuditEventView }) {
  return (
    <TableRow>
      <TableCell className="mono">{formatTimestamp(event.createdAt)}</TableCell>
      <TableCell>
        <Person name={event.actorName} sub={event.actorEmail} size="sm" />
      </TableCell>
      <TableCell>
        <StatusBadge status="submitted" label={event.action} />
      </TableCell>
      <TableCell>
        <span>
          {event.targetType}: <code className="mono">{event.targetId}</code>
        </span>
      </TableCell>
      <TableCell>
        {event.metadataSummary ? (
          <span>{event.metadataSummary}</span>
        ) : (
          <span className="muted">—</span>
        )}
      </TableCell>
    </TableRow>
  );
}

export function AuditTable({ events }: { events: AuditEventView[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Timestamp (UTC)</TableHead>
          <TableHead scope="col">Actor</TableHead>
          <TableHead scope="col">Action</TableHead>
          <TableHead scope="col">Target</TableHead>
          <TableHead scope="col">Details</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {events.map((event) => (
          <AuditRow key={event.id} event={event} />
        ))}
      </TableBody>
    </Table>
  );
}

interface ReportsPaginationProps {
  safePage: number;
  totalPages: number;
  onPrevious: () => void;
  onNext: () => void;
}

export function ReportsPagination({
  safePage,
  totalPages,
  onPrevious,
  onNext,
}: ReportsPaginationProps) {
  return (
    <div className="section__head">
      <span className="section__count">
        Page {safePage} of {totalPages}
      </span>
      <div className="cluster">
        <Button size="sm" disabled={safePage <= 1} onClick={onPrevious}>
          Previous
        </Button>
        <Button size="sm" disabled={safePage >= totalPages} onClick={onNext}>
          Next
        </Button>
      </div>
    </div>
  );
}

export function EmptyAudit({ hasFilters }: { hasFilters: boolean }) {
  return (
    <EmptyState
      title="No audit events found"
      text={
        hasFilters
          ? "Try adjusting your search query or action type filter."
          : "Administrative and academic audit events will appear here as actions occur."
      }
    />
  );
}
