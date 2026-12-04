# Private messaging

A private conversation exists per thesis once a coordinator is assigned. Only the student and the supervising coordinator are participants. Real pages `/messages`, `/coordinator/messages`. Feature `src/features/messaging`. Messages carry timestamps, optional PDF or ZIP attachments, read receipts, and typing indicators. The message row in PostgreSQL is the authoritative record; socket events carry only identifiers, and clients fetch message content through an authorized server action.

```mermaid
sequenceDiagram
	participant S as Student
	participant N as Next.js
	participant P as PostgreSQL
	participant IO as Socket.IO
	participant C as Coordinator

	S->>N: POST /api/messages (text, optional file)
	N->>N: authorize conversation membership
	N->>P: insert message and attachment (tx)
	P-->>N: committed
	N->>IO: publish message.created (ids only)
	IO-->>C: deliver event
	C->>N: load messages (server action)
	C->>N: mark read (server action)
	N->>P: set readAt
	N->>IO: publish message.read
	IO-->>S: read receipt
```

## Components

`MessagesWorkspace` (server), `ConversationList` (server), `ChatPanel`, `AttachmentPicker`. `POST /api/messages`. `loadMessagesAction`, `markReadAction`.

## Rules

| Rule | Behavior |
|---|---|
| Membership | Sending, loading, and marking read require a `ConversationParticipant` row, otherwise `forbidden`. |
| Opening | The conversation is created on first load once `Thesis.coordinatorId` is set. One conversation per thesis (unique `thesisId`). |
| Content | Trimmed text up to 2000 characters, or an attachment, or both. |
| Attachments | PDF or ZIP up to `MAX_UPLOAD_BYTES` (50 MiB), validated before storage. Downloads use signed, user-bound links and are limited to the two participants. |
| Read receipts | Opening a conversation marks the other participant's unread messages read and publishes `message.read` with the message ids. |
| Typing | The client emits `typing` on the socket. The server relays `message.typing` only to other sockets subscribed to the same conversation. Nothing is stored. |
| Offline alert | If `recipients===0` for `message.created`, recipient gets one email with sender + thesis title, never message text; suppressed while an unread `emailAlertedAt` message exists. Link `/messages` or `/coordinator/messages`. |

If the event server is unreachable, publishing is skipped and the recipient is treated as offline, so the email alert still goes out.
