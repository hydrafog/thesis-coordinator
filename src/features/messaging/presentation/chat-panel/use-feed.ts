"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { REALTIME_EVENTS } from "@/core/events/channels";
import { useChannel } from "@/core/events/client";
import { loadMessagesAction, markReadAction } from "../../actions";
import {
  markMessagesRead,
  mergeMessages,
  type MessageView,
} from "../../domain/message";

const TYPING_EXPIRY_MS = 4_000;

function readPayload(
  payload: unknown,
): { messageIds: string[]; readAt: string } | null {
  const data = payload as { messageIds?: unknown; readAt?: unknown } | null;
  if (
    data &&
    Array.isArray(data.messageIds) &&
    data.messageIds.every((id) => typeof id === "string") &&
    typeof data.readAt === "string"
  ) {
    return { messageIds: data.messageIds, readAt: data.readAt };
  }
  return null;
}

function useTypingIndicator(currentUserId: string) {
  const [counterpartTyping, setCounterpartTyping] = useState(false);
  const typingExpiry = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleTypingEvent(payload: unknown) {
    const data = payload as { userId?: unknown; typing?: unknown } | null;
    if (!data || data.userId === currentUserId) {
      return;
    }
    setCounterpartTyping(data.typing === true);
    if (typingExpiry.current) {
      clearTimeout(typingExpiry.current);
    }
    typingExpiry.current = setTimeout(
      () => setCounterpartTyping(false),
      TYPING_EXPIRY_MS,
    );
  }

  return { counterpartTyping, handleTypingEvent };
}

function markIncomingRead(messages: MessageView[], currentUserId: string) {
  return markMessagesRead(
    messages,
    messages
      .filter((entry) => entry.senderId !== currentUserId)
      .map((entry) => entry.id),
    new Date().toISOString(),
  );
}

interface ChatFeedOptions {
  conversationId: string;
  currentUserId: string;
  channel: string;
  initialMessages: MessageView[];
}

export function useChatFeed(options: ChatFeedOptions) {
  const { conversationId, currentUserId, channel, initialMessages } = options;
  const [messages, setMessages] = useState(initialMessages);
  const { counterpartTyping, handleTypingEvent } =
    useTypingIndicator(currentUserId);

  const refresh = useCallback(async () => {
    const result = await loadMessagesAction(conversationId);
    if (result.success) {
      setMessages((current) => mergeMessages(current, result.messages));
    }
  }, [conversationId]);

  useChannel(channel, {
    [REALTIME_EVENTS.MESSAGE_CREATED]: () => {
      void refresh();
    },
    [REALTIME_EVENTS.MESSAGE_READ]: (payload) => {
      const read = readPayload(payload);
      if (read) {
        setMessages((current) =>
          markMessagesRead(current, read.messageIds, read.readAt),
        );
      }
    },
    [REALTIME_EVENTS.MESSAGE_TYPING]: handleTypingEvent,
  });

  const unreadCount = messages.filter(
    (message) => message.senderId !== currentUserId && !message.readAt,
  ).length;
  useEffect(() => {
    if (unreadCount === 0) {
      return;
    }
    void markReadAction(conversationId).then((result) => {
      if (!result.success) {
        return;
      }
      setMessages((current) => markIncomingRead(current, currentUserId));
    });
  }, [unreadCount, conversationId, currentUserId]);

  return { messages, setMessages, counterpartTyping };
}

export function useScrollToEnd(messageCount: number) {
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = logRef.current;
    if (log) {
      log.scrollTop = log.scrollHeight;
    }
  }, [messageCount]);

  return logRef;
}
