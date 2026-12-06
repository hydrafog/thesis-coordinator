"use client";

import React, { useMemo } from "react";
import { EVENT_CHANNELS } from "@/core/events/channels";
import { EmptyState } from "@/core/ui/empty-state";
import {
  PageTopbarTriggers,
  useInspector,
  type TopbarTriggerItem,
} from "@/core/ui/inspector";
import type { MessageView } from "../domain/message";
import {
  ChatComposer,
  ChatHead,
  MessageLog,
  ThreadDetailsInspectorBody,
  quickLinkFor,
} from "./chat-panel/views";
import { useChatComposer } from "./chat-panel/use-composer";
import { useChatFeed, useScrollToEnd } from "./chat-panel/use-feed";

export interface ChatPanelProps {
  conversationId: string;
  currentUserId: string;
  counterpartName: string;
  thesisTitle: string;
  thesisId?: string | null;
  basePath?: string;
  unreadCount?: number;
  initialMessages: MessageView[];
  maxBytes: number;
}

export function ChatPanel(props: ChatPanelProps) {
  const {
    conversationId,
    currentUserId,
    counterpartName,
    thesisTitle,
    unreadCount = 0,
    maxBytes,
  } = props;
  const { toggleInspector } = useInspector();
  const channel = EVENT_CHANNELS.conversation(conversationId);
  const feed = useChatFeed({
    conversationId,
    currentUserId,
    channel,
    initialMessages: props.initialMessages,
  });
  const composer = useChatComposer({
    conversationId,
    channel,
    setMessages: feed.setMessages,
  });
  const logRef = useScrollToEnd(feed.messages.length);
  const quickLink = quickLinkFor(props.basePath, props.thesisId);

  const triggers = useMemo<TopbarTriggerItem[]>(
    () => [
      {
        id: "updates",
        label: unreadCount > 0 ? `Alerts (${unreadCount})` : "Alerts",
        icon: "notification-line",
        dot: unreadCount > 0,
        onSelect: () =>
          toggleInspector({
            id: "updates",
            title: "Alerts",
            subtitle: `${unreadCount} ${unreadCount === 1 ? "unread message" : "unread messages"}`,
            body: (
              <EmptyState
                title={
                  unreadCount > 0
                    ? `${unreadCount} unread message${unreadCount === 1 ? "" : "s"}`
                    : "No alerts right now"
                }
                text="New messages, feedback, and proposal updates appear here."
              />
            ),
          }),
      },
    ],
    [toggleInspector, unreadCount],
  );

  function openThreadDetails() {
    toggleInspector({
      id: "thread-details",
      title: thesisTitle || "Thesis details",
      subtitle: counterpartName,
      body: (
        <ThreadDetailsInspectorBody
          counterpartName={counterpartName}
          thesisTitle={thesisTitle}
          messages={feed.messages}
          quickLink={quickLink}
        />
      ),
    });
  }

  return (
    <section className="chat__main" aria-label="Thesis conversation">
      <PageTopbarTriggers items={triggers} />

      <ChatHead
        counterpartName={counterpartName}
        thesisTitle={thesisTitle}
        onOpenDetails={openThreadDetails}
      />

      <MessageLog
        logRef={logRef}
        messages={feed.messages}
        currentUserId={currentUserId}
        counterpartName={counterpartName}
      />

      {feed.counterpartTyping ? (
        <p className="chat__typing" role="status">
          {counterpartName} is typing...
        </p>
      ) : null}

      <ChatComposer
        conversationId={conversationId}
        counterpartName={counterpartName}
        maxBytes={maxBytes}
        composer={composer}
      />
    </section>
  );
}
