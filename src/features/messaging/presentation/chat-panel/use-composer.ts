"use client";

import React, { useRef, useState } from "react";
import { emitTyping } from "@/core/events/client";
import { mergeMessages, type MessageView } from "../../domain/message";

const TYPING_IDLE_MS = 2_000;

interface ChatComposerOptions {
  conversationId: string;
  channel: string;
  setMessages: React.Dispatch<React.SetStateAction<MessageView[]>>;
}

function buildMessageForm(
  conversationId: string,
  text: string,
  file: File | null,
): FormData {
  const data = new FormData();
  data.set("conversationId", conversationId);
  data.set("content", text);
  if (file) {
    data.set("file", file);
  }
  return data;
}

async function postMessageForm(data: FormData) {
  const response = await fetch("/api/messages", {
    method: "POST",
    body: data,
  });
  const body = (await response.json().catch(() => null)) as {
    message?: MessageView;
    error?: string;
  } | null;
  return { ok: response.ok, body };
}

function useTypingSignal(channel: string) {
  const typingStop = useRef<ReturnType<typeof setTimeout> | null>(null);

  return function signalTyping() {
    emitTyping(channel, true);
    if (typingStop.current) {
      clearTimeout(typingStop.current);
    }
    typingStop.current = setTimeout(
      () => emitTyping(channel, false),
      TYPING_IDLE_MS,
    );
  };
}

export function useChatComposer(options: ChatComposerOptions) {
  const { conversationId, channel, setMessages } = options;
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const signalTyping = useTypingSignal(channel);

  function handleTextChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    setText(event.target.value);
    signalTyping();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || (text.trim() === "" && !file)) {
      return;
    }
    setError(null);
    setSending(true);
    const data = buildMessageForm(conversationId, text, file);
    try {
      const { ok, body } = await postMessageForm(data);
      if (!ok || !body?.message) {
        setError(body?.error ?? "The message could not be sent.");
        return;
      }
      const sent = body.message;
      setMessages((current) => mergeMessages(current, [sent]));
      setText("");
      setFile(null);
      emitTyping(channel, false);
    } finally {
      setSending(false);
    }
  }

  return {
    text,
    file,
    setFile,
    error,
    setError,
    sending,
    formRef,
    handleTextChange,
    handleSubmit,
  };
}

export type ChatComposerState = ReturnType<typeof useChatComposer>;
