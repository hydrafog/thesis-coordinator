"use client";

import React from "react";
import Link from "next/link";
import { Avatar } from "@/core/ui/avatar";
import type { ConversationSummary } from "../domain/conversation";

export interface ConversationListItem extends ConversationSummary {
  thesisId?: string | null;
}

export interface ConversationListProps {
  conversations: ConversationListItem[];
  activeId: string | null;
  basePath: string;
}

export function ConversationList({
  conversations,
  activeId,
  basePath,
}: ConversationListProps) {
  return (
    <nav className="chat__people" aria-label="Conversations">
      {conversations.map((conversation) => {
        const isCurrent = conversation.id === activeId;
        return (
          <Link
            key={conversation.id}
            className="chat__thread"
            href={`${basePath}?c=${conversation.id}`}
            aria-current={isCurrent ? "page" : undefined}
          >
            <Avatar name={conversation.counterpartName} size="md" />
            <span className="person__name">{conversation.counterpartName}</span>
          </Link>
        );
      })}
    </nav>
  );
}
