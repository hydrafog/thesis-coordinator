# Real-time events

The Socket.IO server runs as a dedicated Node process (`pnpm events:start`, Compose service `events`, port `EVENTS_PORT=3001`, built with `tsconfig.events.json`). Next.js publishes events after committing database transactions; clients re-fetch content through authorized server actions. Socket payloads carry identifiers only, never message text or private records.

## Connection flow

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Socket.IO server
    participant A as Next.js /api/auth/session
    participant P as PostgreSQL

    C->>S: connect (session cookie, Origin == APP_URL)
    S->>A: GET session with forwarded cookie
    A-->>S: userId + roles + expiry
    S-->>C: connected (disconnects at session expiry)
    C->>S: subscribe("conversation:<id>")
    S->>P: check membership (canSubscribe)
    P-->>S: member or not
    S-->>C: ack {ok:true} or {ok:false,error}
```

- CORS `origin = APP_URL`, `credentials: true`; `allowRequest` allows missing or exact-`APP_URL` origins.
- Session resolves via `${APP_INTERNAL_URL}/api/auth/session` (3s timeout) with disconnect scheduled at session expiry.
- Channel syntax (`parseChannel`): `<kind>:<id>` where `kind` is `conversation | thesis | coordinator | committee | defense` and `id` matches `[A-Za-z0-9_-]{1,64}`.

## Channel access (`canSubscribe`)

Staff = `ADMINISTRATOR` or `SECRETARY`.

| Channel | Allowed subscribers |
|---|---|
| `conversation:<id>` | `ConversationParticipant` rows only |
| `thesis:<id>` | Staff, or thesis student/advisor |
| `coordinator:<profileId>` | Staff, any `STUDENT`, or that advisor |
| `committee:<id>` | Staff, or `CommitteeMember` |
| `defense:<slotId>` | Staff, slot committee members, or thesis student/advisor |

## Client and server protocol

- `subscribe(channel, ack?)` -> `{ok, error?}` (`invalid_channel`, `forbidden`, `internal_error`).
- `unsubscribe(channel)`.
- `typing {channel, typing}` — conversation channels only, relayed as `message.typing` to other sockets in the room without persistence.
- Browser client (`src/core/events/client.ts`): shared Socket.IO singleton (`useChannel`, `emitTyping`). `CoordinatorDirectory` manages its own `io(...)` subscription.

## Publishing

Server actions and route handlers call `publishEvent({channel, event, payload, excludeUserId?})` -> `POST /internal/publish` with `Authorization: Bearer EVENTS_INTERNAL_TOKEN` (`PUBLISH_TIMEOUT_MS=2000`, 64 KiB body cap, `timingSafeEqual`). Publishing never throws; missing configuration or network failures degrade to `{recipients: 0}`. Health endpoint: `GET /healthz`.

## Event catalog

| Event | Emitted | Channel | Payload |
|---|---|---|---|
| `proposal.decided` | yes | `coordinator:<id>` on submit; `thesis:<id>` on revise/decide | submit/revise: `{proposalId, thesisId, state:"SUBMITTED"}`; decide: `{proposalId, thesisId, decision, reason, revision}` |
| `capacity.changed` | yes | `coordinator:<id>` | `{coordinatorId, quota, acceptedCount, remainingCapacity}` |
| `message.created` | yes | `conversation:<id>` | `{messageId, conversationId, senderId}` (`excludeUserId=sender`) |
| `message.read` | yes | `conversation:<id>` | `{conversationId, readerId, messageIds, readAt}` |
| `message.typing` | yes | `conversation:<id>` | `{conversationId, userId, typing}` |
| `defense.slot.changed` | no | `defense:<id>` | Catalogued only |
| `gradebook.updated` | no | `defense:<id>` / `committee:<id>` | Catalogued only |
| `gradebook.closed` | no | `defense:<id>` / `committee:<id>` | Catalogued only |

## Active UI consumers

- `/proposals` (`CoordinatorDirectory`): listens to `capacity.changed` on `coordinator:<id>` channels to keep advisor place counts live.
- `/messages` and `/coordinator/messages` (`ChatPanel`): listens to `message.created`, `message.read`, and `message.typing` on `conversation:<id>`.
- `/coordinator/schedule?tab=grading` and `/defense`: use server-side `revalidatePath` without WebSocket subscriptions.

## Offline email

When `recipients === 0` for `message.created`, Thesara sends a single plain-text `unreadMessageAlert` email (sender + thesis title, no message body), linking to `/messages` or `/coordinator/messages`, and sets `emailAlertedAt` to suppress duplicate alerts until read.

## Configuration

`EVENTS_URL`, `EVENTS_INTERNAL_TOKEN`, `EVENTS_PORT`, `APP_INTERNAL_URL`, `APP_URL`, `NEXT_PUBLIC_EVENTS_URL`.
