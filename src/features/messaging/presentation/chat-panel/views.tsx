"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/core/ui/button";
import { FileIcon, Icon } from "@/core/ui/icon";
import { formatClock } from "@/lib/utils/date";
import {
  MAX_MESSAGE_LENGTH,
  deliveryStateOf,
  type MessageView,
} from "../../domain/message";
import { AttachmentPicker } from "../attachment-picker";
import type { ChatComposerState } from "./use-composer";

interface QuickLink {
  href: string;
  label: string;
}

export function quickLinkFor(
  basePath: string | undefined,
  thesisId: string | null | undefined,
): QuickLink | null {
  return basePath === "/messages"
    ? { href: "/supervision", label: "My Thesis" }
    : basePath === "/coordinator/messages" && thesisId
      ? {
          href: `/students?tab=feedback&thesisId=${encodeURIComponent(thesisId)}`,
          label: "Chapter feedback",
        }
      : null;
}

export function ChatHead({
  counterpartName,
  thesisTitle,
  quickLink,
}: {
  counterpartName: string;
  thesisTitle: string;
  quickLink: QuickLink | null;
}) {
  return (
    <header className="chat__head">
      <div>
        <h2 className="section__label">{counterpartName}</h2>
        <p className="muted">{thesisTitle}</p>
      </div>
      {quickLink && (
        <Link className="btn btn--outline btn--sm" href={quickLink.href}>
          <Icon name="document-2-line" small />
          <span>{quickLink.label}</span>
        </Link>
      )}
    </header>
  );
}

function MessageBubble({
  message,
  mine,
}: {
  message: MessageView;
  mine: boolean;
}) {
  return (
    <div className="bubble-row" data-mine={mine}>
      <div className="bubble">
        {message.content && <p>{message.content}</p>}
        {message.attachments.map((attachment) => (
          <a
            key={attachment.id}
            className="bubble__file"
            href={attachment.downloadUrl}
          >
            <FileIcon fileName={attachment.fileName} small />
            <span>{attachment.fileName}</span>
          </a>
        ))}
      </div>
      <span className="bubble__stamp">
        {formatClock(message.createdAt)}
        {mine && deliveryStateOf(message) === "read"
          ? ", Read"
          : mine
            ? ", Sent"
            : ""}
      </span>
    </div>
  );
}

export function MessageLog({
  logRef,
  messages,
  currentUserId,
  counterpartName,
}: {
  logRef: React.RefObject<HTMLDivElement | null>;
  messages: MessageView[];
  currentUserId: string;
  counterpartName: string;
}) {
  return (
    <div
      ref={logRef}
      className="chat__log"
      role="log"
      aria-live="polite"
      aria-label={`Messages with ${counterpartName}`}
    >
      {messages.length === 0 ? (
        <p className="muted-block">
          No messages yet. Send a message to {counterpartName}.
        </p>
      ) : (
        messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            mine={message.senderId === currentUserId}
          />
        ))
      )}
    </div>
  );
}

function ComposerInput({
  conversationId,
  composer,
}: {
  conversationId: string;
  composer: ChatComposerState;
}) {
  return (
    <>
      <label className="sr-only" htmlFor={`message-${conversationId}`}>
        Write a message
      </label>
      <textarea
        className="textarea"
        id={`message-${conversationId}`}
        rows={1}
        maxLength={MAX_MESSAGE_LENGTH}
        placeholder="Write a message"
        value={composer.text}
        onChange={composer.handleTextChange}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            composer.formRef.current?.requestSubmit();
          }
        }}
      />
    </>
  );
}

export function ChatComposer({
  conversationId,
  maxBytes,
  composer,
}: {
  conversationId: string;
  maxBytes: number;
  composer: ChatComposerState;
}) {
  const { formRef, handleSubmit, file, setFile, setError, sending, error } =
    composer;
  return (
    <form
      ref={formRef}
      className="chat__composer"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="chat__composer-row">
        <AttachmentPicker
          id={`attachment-${conversationId}`}
          file={file}
          maxBytes={maxBytes}
          disabled={sending}
          onChange={setFile}
          onError={setError}
        />
        <ComposerInput conversationId={conversationId} composer={composer} />
        <Button type="submit" variant="primary" disabled={sending}>
          <Icon name="send-line" small />
          <span>Send</span>
        </Button>
      </div>
      {error ? (
        <p className="chat__composer-note" role="alert">
          {error}
        </p>
      ) : (
        <p className="chat__composer-note">
          PDF or ZIP, up to {Math.floor(maxBytes / 1_048_576)} MB.
        </p>
      )}
    </form>
  );
}
