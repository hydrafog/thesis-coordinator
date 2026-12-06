"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/core/ui/button";
import { FileIcon, Icon } from "@/core/ui/icon";
import { Person } from "@/core/ui/person";
import { formatClock } from "@/lib/utils/date";
import {
  MAX_MESSAGE_LENGTH,
  deliveryStateOf,
  type MessageView,
} from "../../domain/message";
import { AttachmentPicker } from "../attachment-picker";
import type { ChatComposerState } from "./use-composer";

export interface QuickLink {
  href: string;
  label: string;
}

export function quickLinkFor(
  basePath: string | undefined,
  thesisId: string | null | undefined,
): QuickLink | null {
  return basePath === "/messages"
    ? { href: "/supervision", label: "Open My Thesis" }
    : basePath === "/coordinator/messages" && thesisId
      ? {
          href: `/students?tab=feedback&thesisId=${encodeURIComponent(thesisId)}`,
          label: "Open Chapter Feedback",
        }
      : null;
}

export function ChatHead({
  counterpartName,
  thesisTitle,
  onOpenDetails,
}: {
  counterpartName: string;
  thesisTitle: string;
  onOpenDetails: () => void;
}) {
  return (
    <header className="chat__head">
      <Person
        name={counterpartName}
        sub={thesisTitle || "Thesis supervision"}
        size="md"
      />
      <Button
        size="sm"
        icon={<Icon name="layout-rightbar-open-line" small />}
        onClick={onOpenDetails}
      >
        Thesis and files
      </Button>
    </header>
  );
}

export function ThreadDetailsInspectorBody({
  counterpartName,
  thesisTitle,
  messages,
  quickLink,
}: {
  counterpartName: string;
  thesisTitle: string;
  messages: MessageView[];
  quickLink: QuickLink | null;
}) {
  const files = messages.flatMap((m) =>
    m.attachments.map((att) => ({ ...att, createdAt: m.createdAt })),
  );

  return (
    <div className="stack">
      <div className="section">
        <h3 className="section__label">Shared attachments</h3>
        {files.length === 0 ? (
          <p className="muted-block">No files shared in this conversation.</p>
        ) : (
          <div className="resource-list">
            {files.map((file) => (
              <div key={file.id} className="resource-row">
                <div className="resource-row__top">
                  <div className="resource-row__info">
                    <FileIcon fileName={file.fileName} small />
                    <span className="resource-row__name" title={file.fileName}>
                      {file.fileName}
                    </span>
                  </div>
                  <a className="btn btn--ghost btn--sm" href={file.downloadUrl}>
                    <Icon name="download-2-line" small />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="section">
        <h3 className="section__label">Thesis details</h3>
        <div className="kv">
          <div className="kv__row">
            <span className="kv__key">Topic</span>
            <span className="kv__value">{thesisTitle}</span>
          </div>
          <div className="kv__row">
            <span className="kv__key">Participant</span>
            <span className="kv__value">{counterpartName}</span>
          </div>
        </div>
        {quickLink ? (
          <div className="cluster">
            <Link className="btn btn--primary btn--sm" href={quickLink.href}>
              {quickLink.label}
            </Link>
          </div>
        ) : null}
      </div>
    </div>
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
          No messages yet. Write a message to {counterpartName}.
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

export function ChatComposer({
  conversationId,
  counterpartName,
  maxBytes,
  composer,
}: {
  conversationId: string;
  counterpartName: string;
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
        <label className="sr-only" htmlFor={`message-${conversationId}`}>
          Write a message
        </label>
        <textarea
          className="textarea"
          id={`message-${conversationId}`}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={`Message ${counterpartName}`}
          value={composer.text}
          onChange={composer.handleTextChange}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              composer.formRef.current?.requestSubmit();
            }
          }}
        />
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
          PDF or ZIP up to {Math.floor(maxBytes / 1_048_576)} MB.
        </p>
      )}
    </form>
  );
}
