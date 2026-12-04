# Real-time events

The Socket.IO server runs as its own Node process (`pnpm events:start`, container `events`, port `EVENTS_PORT`=3001, `tsconfig.events.json`). The Next app publishes after committing database changes; clients re-fetch content through authorized server actions/routes. Socket payloads carry identifiers, never message text or grades-for-others.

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

- CORS `origin = APP_URL`, `credentials: true`, `allowRequest` allows missing or exact-APP_URL origin.
- Session resolved at `${APP_INTERNAL_URL}/api/auth/session` (3s timeout), `user.id` + `roles` filtered to known `UserRole`. Disconnect timer at session expiry.
- Channels match `kind:id`, kind ∈ `conversation|thesis|coordinator|committee|defense`, id `[A-Za-z0-9_-]{1,64}`. `parseChannel`.
- `EVENT_CHANNELS`: `conversation:<id>`, `thesis:<id>`, `coordinator:<profileId>`, `committee:<id>`, `defense:<slotId>`.

## Channel access (`canSubscribe`)

Staff = `ADMINISTRATOR` | `SECRETARY`.

| Channel | Who may subscribe |
|---|---|
| `conversation:<id>` | `ConversationParticipant` rows only |
| `thesis:<id>` | Staff, or thesis student/coordinator |
| `coordinator:<profileId>` | Staff, **any `STUDENT`**, or that coordinator |
| `committee:<id>` | Staff, or `CommitteeMember` |
| `defense:<slotId>` | Staff, slot committee members, or thesis student/coordinator |

## Client → server

- `subscribe(channel, ack?)` → `{ok, error?}` (`invalid_channel` / `forbidden` / `internal_error`)
- `unsubscribe(channel)`
- `typing {channel, typing}` — conversation channels only, only if joined; relays `message.typing` to others in the room. Not stored.
- `connect` / `disconnect`

Browser client (`src/core/events/client.ts`, `"use client"`): shared singleton `io(NEXT_PUBLIC_EVENTS_URL || same-origin, {withCredentials:true})`, `useChannel(channel, handlers)`, `emitTyping`. `CoordinatorDirectory` opens its own `io(...)` connection.

## Publishing

Route handlers/server actions call `publishEvent({channel, event, payload, excludeUserId?})` which `POST`s to `POST /internal/publish` on the events server with `Authorization: Bearer EVENTS_INTERNAL_TOKEN`, `PUBLISH_TIMEOUT_MS=2000`. Only the app publishes; the events server rejects unknown events/channels. Server emits `io.in(channel).emit(event, payload)`. `recipients` = distinct user ids in channel minus `excludeUserId`. **`excludeUserId` trims `recipients`; it does not suppress emission to that user.** Publishing **never throws**; unset `EVENTS_URL`/token, non-OK, or network error → `{recipients:0}`. `GET /healthz` on events server.

## Event catalog

All names in `REALTIME_EVENTS`; only `proposal.*`, `capacity.changed`, `message.*` are actually emitted. The events server accepts `defense.slot.changed`, `gradebook.updated`, `gradebook.closed`, but nothing in `src` publishes them.

| Event | Emitted? | Channel | Payload |
|---|---|---|---|
| `proposal.decided` | yes | `coordinator:<id>` on submit; `thesis:<id>` on revise/decide | submit: `{proposalId,thesisId,state:"SUBMITTED"}`; revise: `{proposalId,thesisId,state:"SUBMITTED"}`; decide: `{proposalId,thesisId,decision,reason,revision}` |
| `capacity.changed` | yes | `coordinator:<id>` | `{coordinatorId,quota,acceptedCount,remainingCapacity}` (on approval; on coordinator profile save) |
| `message.created` | yes | `conversation:<id>` | `{messageId,conversationId,senderId}`, `excludeUserId=sender` |
| `message.read` | yes | `conversation:<id>` | `{conversationId,readerId,messageIds,readAt}` |
| `message.typing` | yes | `conversation:<id>` | `{conversationId,userId,typing}` (to others) |
| `defense.slot.changed` | **no** | `defense:<id>` | — (catalogued only) |
| `gradebook.updated` | **no** | `defense:<id>`/`committee:<id>` | — (catalogued only) |
| `gradebook.closed` | **no** | `defense:<id>`/`committee:<id>` | — (catalogued only) |

## Client consumers

- `ChatPanel` (`useChannel` on `conversation:<id>`): `message.created`→reload; `message.read`→mark read; `message.typing`→typing indicator; emits `typing`. `TYPING_IDLE_MS=2000`, `TYPING_EXPIRY_MS=4000`.
- `CoordinatorDirectory`: own socket, `capacity.changed` on each `coordinator:<id>`.

## Offline email

If `recipients === 0` for `message.created`, a one-per-unread-run email `unreadMessageAlert` is sent to the offline recipient (never message text); `emailAlertedAt` set; suppressed while an unread alerted message exists; recipient link `/messages` or `/coordinator/messages`. `message.created` itself still reaches any connected sender.

## Configuration

`EVENTS_URL`, `EVENTS_INTERNAL_TOKEN`, `EVENTS_PORT`, `APP_INTERNAL_URL`, `APP_URL`, `NEXT_PUBLIC_EVENTS_URL`. Internal HTTP body ≤64 KiB; `timingSafeEqual`.
