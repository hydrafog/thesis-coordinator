# Private messaging

One private conversation exists per thesis once an advisor is assigned (`Thesis.coordinatorId`). Only the student and supervising advisor are participants. Pages: `/messages` (student) and `/coordinator/messages` (advisor). Feature slice: `src/features/messaging`. Messages support text, optional PDF or ZIP attachments with `FileIcon` indicators, read receipts, and typing indicators. PostgreSQL holds the authoritative message history; Socket.IO events carry identifiers only, and clients fetch content via authorized server actions.

```mermaid
sequenceDiagram
    participant S as Student
    participant N as Next.js
    participant P as PostgreSQL
    participant IO as Socket.IO
    participant A as Advisor

    S->>N: POST /api/messages (text, optional file)
    N->>N: authorize conversation membership
    N->>P: insert message and attachment (tx)
    P-->>N: committed
    N->>IO: publish message.created (ids only)
    IO-->>A: deliver event
    A->>N: load messages (server action)
    A->>N: mark read (server action)
    N->>P: set readAt
    N->>IO: publish message.read
    IO-->>S: read receipt
```

## Components and layout

- `MessagesWorkspace` (server): renders `.chat--single` when the user has a single conversation (typical student view), multi-thread split when multiple threads exist (advisor view), or a calm locked card (`Messages open after topic approval`) before approval.
- `ConversationList` (server): lists threads with DiceBear `Avatar`, unread `StatusBadge`, and latest preview (`?c=<id>`).
- `ChatPanel` (`"use client"`): subscribes to `conversation:<id>` (`useChannel`, `emitTyping`), displays PDF/ZIP attachments with `FileIcon`, provides advisors a direct link to `/students?tab=feedback&thesisId=<id>`, and calls `POST /api/messages`, `loadMessagesAction`, and `markReadAction`.
- `AttachmentPicker` (`"use client"`): validates PDF/ZIP type and size before submission.

## Rules

| Rule | Behavior |
|---|---|
| Membership | Sending, loading, and marking read require a `ConversationParticipant` row; otherwise `forbidden`. |
| Opening | Created on first load once `Thesis.coordinatorId` is set (unique `thesisId`). |
| Content | Trimmed text up to 2000 characters, or an attachment, or both. |
| Attachments | PDF or ZIP up to `MAX_UPLOAD_BYTES` (50 MiB), validated before storage. Downloads use user-bound HMAC links restricted to the two participants (`staffAllowed=false`). |
| Read receipts | Opening a thread marks unread messages from the counterpart read and emits `message.read`. |
| Typing | Client emits `typing`; server relays `message.typing` to other sockets in the room without persistence. |
| Offline alert | When `recipients === 0` on `message.created`, sends one plain-text Thesara email with sender and thesis title (never message body), suppressed while an unread `emailAlertedAt` message exists. Links to `/messages` or `/coordinator/messages`. |

When the events server is unreachable, publishing degrades to a no-op and the recipient is treated as offline so email alerts still send.
