"use client";

import React, { useMemo, useState } from "react";
import type { ThesisStatus } from "@prisma/client";
import { Avatar } from "@/core/ui/avatar";
import { Icon } from "@/core/ui/icon";
import { StatusBadge, type Tone } from "@/core/ui/status-badge";
import { formatClock } from "@/lib/utils/date";
import type { ConversationSummary } from "../domain/conversation";

export interface ConversationListItem extends ConversationSummary {
  thesisId?: string | null;
  thesisStatus?: ThesisStatus | null;
}

export interface ConversationListProps {
  conversations: ConversationListItem[];
  activeId: string | null;
  basePath: string;
}

const THESIS_STATUS_BADGE: Record<ThesisStatus, { label: string; tone: Tone }> =
  {
    PROPOSED: { label: "Proposed", tone: "info" },
    IN_PROGRESS: { label: "In progress", tone: "info" },
    SUBMITTED: { label: "Submitted", tone: "warning" },
    DEFENDED: { label: "Defended", tone: "success" },
    ARCHIVED: { label: "Archived", tone: "neutral" },
  };

function ConversationSearch({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (value: string) => void;
}) {
  return (
    <div className="search">
      <Icon name="search-line" small />
      <label className="sr-only" htmlFor="conversation-search">
        Filter conversations
      </label>
      <input
        id="conversation-search"
        type="search"
        placeholder="Search people or thesis"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
    </div>
  );
}

function ConversationThread({
  conversation,
  activeId,
  basePath,
}: {
  conversation: ConversationListItem;
  activeId: string | null;
  basePath: string;
}) {
  const thesisBadge = conversation.thesisStatus
    ? THESIS_STATUS_BADGE[conversation.thesisStatus]
    : null;
  return (
    <a
      className="chat__thread"
      href={`${basePath}?c=${conversation.id}`}
      aria-current={conversation.id === activeId ? "page" : undefined}
    >
      <Avatar name={conversation.counterpartName} size="md" />
      <span className="chat__thread-copy">
        <span className="chat__thread-name">
          <span className="cluster">
            <span>{conversation.counterpartName}</span>
            {thesisBadge ? (
              <StatusBadge
                status={conversation.thesisStatus ?? "draft"}
                tone={thesisBadge.tone}
                label={thesisBadge.label}
              />
            ) : null}
          </span>
          {conversation.unreadCount > 0 ? (
            <StatusBadge
              status="unread"
              tone="info"
              label={String(conversation.unreadCount)}
            />
          ) : conversation.lastMessageAt ? (
            <span className="muted">
              {formatClock(conversation.lastMessageAt)}
            </span>
          ) : null}
        </span>
        <span className="chat__thread-preview">
          {conversation.lastMessagePreview ?? "No messages yet"}
        </span>
      </span>
    </a>
  );
}

export function ConversationList({
  conversations,
  activeId,
  basePath,
}: ConversationListProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return conversations;
    }
    return conversations.filter(
      (conversation) =>
        conversation.counterpartName.toLowerCase().includes(normalized) ||
        conversation.thesisTitle.toLowerCase().includes(normalized),
    );
  }, [conversations, query]);

  return (
    <nav className="chat__people" aria-label="Conversations">
      <ConversationSearch query={query} onQueryChange={setQuery} />

      {filtered.length === 0 ? (
        <p className="muted-block">No matching conversations.</p>
      ) : (
        filtered.map((conversation) => (
          <ConversationThread
            key={conversation.id}
            conversation={conversation}
            activeId={activeId}
            basePath={basePath}
          />
        ))
      )}
    </nav>
  );
}
