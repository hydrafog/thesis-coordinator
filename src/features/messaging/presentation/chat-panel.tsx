"use client";

import { EVENT_CHANNELS } from "@/core/events/channels";
import type { MessageView } from "../domain/message";
import {
  ChatComposer,
  ChatHead,
  MessageLog,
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
  initialMessages: MessageView[];
  maxBytes: number;
}

export function ChatPanel(props: ChatPanelProps) {
  const { conversationId, currentUserId, counterpartName, maxBytes } = props;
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

  return (
    <section className="chat__main" aria-label="Thesis conversation">
      <ChatHead
        counterpartName={counterpartName}
        thesisTitle={props.thesisTitle}
        quickLink={quickLinkFor(props.basePath, props.thesisId)}
      />

      <MessageLog
        logRef={logRef}
        messages={feed.messages}
        currentUserId={currentUserId}
        counterpartName={counterpartName}
      />

      <p className="chat__typing" role="status">
        {feed.counterpartTyping ? `${counterpartName} is typing...` : ""}
      </p>

      <ChatComposer
        conversationId={conversationId}
        maxBytes={maxBytes}
        composer={composer}
      />
    </section>
  );
}
