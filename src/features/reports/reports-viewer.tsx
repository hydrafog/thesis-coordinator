"use client";

import React, { useMemo, useState } from "react";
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

export interface AuditEventView {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  actorName: string;
  actorEmail: string;
  metadataSummary: string;
  createdAt: string;
}

interface ReportsViewerProps {
  events: AuditEventView[];
}

const PAGE_SIZE = 15;

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export function ReportsViewer({ events }: ReportsViewerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const actionTypes = useMemo(() => {
    return [...new Set(events.map((event) => event.action))].sort();
  }, [events]);

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return events.filter((event) => {
      if (actionFilter !== "ALL" && event.action !== actionFilter) {
        return false;
      }
      if (query) {
        const haystack = [
          event.actorName,
          event.actorEmail,
          event.action,
          event.targetType,
          event.targetId,
          event.metadataSummary,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [events, actionFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageEvents = filteredEvents.slice(startIndex, startIndex + PAGE_SIZE);

  const hasFilters = Boolean(searchQuery.trim()) || actionFilter !== "ALL";

  return (
    <div className="stack">
      <div className="cluster">
        <input
          type="search"
          aria-label="Search audit events by actor, target, or details"
          placeholder="Search actor, target, or details..."
          className="input input--sm"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
        />

        <select
          aria-label="Filter audit events by action type"
          className="select input--sm"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">All actions</option>
          {actionTypes.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>

        {hasFilters && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearchQuery("");
              setActionFilter("ALL");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        )}

        <span className="section__count">
          {filteredEvents.length}{" "}
          {filteredEvents.length === 1 ? "event" : "events"}
        </span>
      </div>

      {pageEvents.length === 0 ? (
        <EmptyState
          title="No audit events found"
          text={
            hasFilters
              ? "Try adjusting your search query or action type filter."
              : "Administrative and academic audit events will appear here as actions occur."
          }
        />
      ) : (
        <>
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
              {pageEvents.map((event) => (
                <TableRow key={event.id}>
                  <TableCell>{formatTimestamp(event.createdAt)}</TableCell>
                  <TableCell>
                    <Person name={event.actorName} sub={event.actorEmail} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status="submitted" label={event.action} />
                  </TableCell>
                  <TableCell>
                    <span>
                      {event.targetType}: <code>{event.targetId}</code>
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
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="section__head">
              <span className="section__count">
                Page {safePage} of {totalPages}
              </span>
              <div className="cluster">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
