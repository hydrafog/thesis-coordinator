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

const PAGE_SIZE = 15;

export function formatTimestamp(iso: string): string {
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

export function listActionTypes(events: AuditEventView[]): string[] {
  return [...new Set(events.map((event) => event.action))].sort();
}

export function filterAuditEvents(
  events: AuditEventView[],
  actionFilter: string,
  searchQuery: string,
): AuditEventView[] {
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
}

export function paginateAuditEvents(
  filteredEvents: AuditEventView[],
  page: number,
) {
  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageEvents = filteredEvents.slice(startIndex, startIndex + PAGE_SIZE);
  return { totalPages, safePage, pageEvents };
}
