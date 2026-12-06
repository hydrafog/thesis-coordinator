"use client";

import { useMemo } from "react";
import {
  filterAuditEvents,
  listActionTypes,
  paginateAuditEvents,
  type AuditEventView,
} from "./reports-viewer/data";
import {
  AuditTable,
  EmptyAudit,
  ReportsPagination,
  ReportsToolbar,
} from "./reports-viewer/parts";
import { useReportsFilters } from "./reports-viewer/use-filters";

export type { AuditEventView };

interface ReportsViewerProps {
  events: AuditEventView[];
}

export function ReportsViewer({ events }: ReportsViewerProps) {
  const filters = useReportsFilters();
  const { searchQuery, actionFilter, page, setPage } = filters;

  const actionTypes = useMemo(() => listActionTypes(events), [events]);

  const filteredEvents = useMemo(
    () => filterAuditEvents(events, actionFilter, searchQuery),
    [events, actionFilter, searchQuery],
  );

  const { totalPages, safePage, pageEvents } = paginateAuditEvents(
    filteredEvents,
    page,
  );

  const hasFilters = Boolean(searchQuery.trim()) || actionFilter !== "ALL";

  return (
    <div className="stack">
      <ReportsToolbar
        searchQuery={searchQuery}
        actionFilter={actionFilter}
        actionTypes={actionTypes}
        hasFilters={hasFilters}
        eventCount={filteredEvents.length}
        onSearchChange={filters.changeSearch}
        onActionChange={filters.changeAction}
        onClear={filters.clearFilters}
      />

      {pageEvents.length === 0 ? (
        <EmptyAudit hasFilters={hasFilters} />
      ) : (
        <>
          <AuditTable events={pageEvents} />

          {totalPages > 1 && (
            <ReportsPagination
              safePage={safePage}
              totalPages={totalPages}
              onPrevious={() => setPage((p) => Math.max(1, p - 1))}
              onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
            />
          )}
        </>
      )}
    </div>
  );
}
