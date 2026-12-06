# Page and component map

Exhaustive map of every route in `src/app`, what it renders, what it loads, and which actions or realtime channels it triggers. Route groups `(auth)`, `(student)`, `(coordinator)`, and `(admin)` do not alter URLs. Every data page sets `export const dynamic = "force-dynamic"` except `/reports`, `/messages`, and `/coordinator/messages`. `WorkspaceLayout` (`src/features/identity/presentation/workspace-layout.tsx`, server) wraps all `(student)`, `(coordinator)`, `(admin)`, and `(auth)/onboarding` pages with `AppShell`.

**Core UI primitives**: `AppShell`, `InspectorProvider`, `PageTopbarTriggers`, `AccountMenu`, `SettingsInspectorContent`, `AppearanceSettings`, `Avatar`, `BrailleBar`, `CapacityBar`, `PlacesMeter`, `Button`, `StatusBadge`/`Badge`, `Dialog`/`DialogActions`, `Panel`, `Table`, `Person`, `Metric`, `EmptyState`, `DateChip`, `Icon`, `IconSprite`, `FileIcon`, `BrandMark`. See [Design system](design.md).

**Feature components** (`"use client"` unless marked server, under `src/features/<feature>/presentation/`):

- **identity**: `SignInForm`, `ProfileForm`, `CoordinatorDirectory`, `AccountsManager`, `WorkspaceLayout` (server)
- **proposals**: `ProposalForm`, `ProposalList`, `DecisionPanel`
- **supervision**: `StudentThesisView`, `StudentTable`, `StudentDetailInspector`, `StudentFeedbackPanel`, `MilestoneList`, `DeadlineForm`
- **submissions**: `UploadForm`, `VersionList` (server), `LockControl`
- **review**: `ChapterAnnotator`, `SimilarityReport`, `SupervisorReportForm`
- **messaging**: `MessagesWorkspace` (server), `ConversationList` (server), `ChatPanel`, `AttachmentPicker`
- **defense**: `DefenseTabs`, `ScheduleBoard`, `SlotEditor`, `DossierChecklist`
- **grading**: `GradeEntry`, `LiveAverage`, `SessionControls`

---

## Auth and entry routes

### `/` — `src/app/page.tsx` · authenticated

Server; `force-dynamic`. Calls `getSessionUser()` -> redirects unauthenticated users to `/sign-in` and signed-in users to `defaultHomePathForRoles(roles)`:

- `ADMINISTRATOR` / `SECRETARY` -> `/accounts`
- `COORDINATOR` (Advisor) -> `/overview`
- `COMMITTEE_PRESIDENT` / `COMMITTEE_MEMBER` -> `/coordinator/schedule?tab=grading`
- `STUDENT` -> `/supervision`

### `/sign-in` — `(auth)/sign-in/page.tsx` · public

Server; `force-dynamic`. Signed-in users redirect to `defaultHomePathForRoles`. Renders `main.auth-page > SignInForm` with Thesara `BrandMark`, `THESARA` wordmark, Google Workspace OAuth trigger (when configured), and quick-fill demo accounts (`DEMO_ACCOUNTS`, password `demo123`) when `DEMO_AUTH_ENABLED` is enabled.

### `/onboarding` — `(auth)/onboarding/page.tsx` · authenticated

Server; `force-dynamic`. Wrapped in `WorkspaceLayout`. Loads `findIdentityProfile(user.id)` and `searchParams.verified` (`1 | invalid | expired`). Renders `ProfileForm` for display name, student study group, advisor research areas + 5–7 student quota, email confirmation status (`resendConfirmationEmailAction`), and `AppearanceSettings`. Primary settings access is also available from every page via the sidebar footer Settings inspector.

---

## Student routes `(student)`

Middleware allows `STUDENT`, `COORDINATOR`, `ADMINISTRATOR`, and `SECRETARY` on `/proposals`, `/supervision`, `/defense`, and `/messages`.

### `/supervision` — `(student)/supervision/page.tsx` · **My Thesis** (Student home)

Server; `force-dynamic`. Loads `loadStudentWorkspace(user)`, `getMaxUploadBytes()`, `listStudentProposals(user.id)`, `listMilestonesForThesis`, `findAssignmentForThesis`, and thesis/advisor metadata.

- When no thesis exists yet: renders `Start your thesis` guidance with `/proposals` action and any pending/revision proposals.
- When an active thesis exists: renders `StudentThesisView` with unobstructed topbar triggers (`Advisor`, `Uploaded files`, `Topic details`) opening the right contextual inspector, thesis status and `BrailleBar` completion track, interactive milestone tree (`MilestoneList`), chapter/draft upload (`UploadForm` -> `POST /api/submissions`), and version history with advisor feedback (`VersionList` + `FileIcon`).

### `/proposals` — `(student)/proposals/page.tsx` · **Find an Advisor**

Server; `force-dynamic`. Loads `listCoordinatorDirectory()`, `listStudentProposals(user.id)`, and `findIdentityProfile(user.id)`. Renders `CoordinatorDirectory` with search input, open-places filter, aligned comparison `Table` with DiceBear `Avatar`, `CapacityBar`, and `Propose topic` modal (`ProposalForm` -> `submitProposalAction`), plus student proposal list with `Revise` dialog (`reviseProposalAction`). Subscribes via Socket.IO to `capacity.changed`.

### `/messages` — `(student)/messages/page.tsx` · **Messages**

Server. Loads `MessagesWorkspace` (`basePath="/messages"`, `searchParams.c`). Displays `.chat--single` when one thread exists, or locked state (`Messages open after topic approval`) before approval. `ChatPanel` connects to `conversation:<id>` (`message.created`, `message.read`, `message.typing`), uses `AttachmentPicker` (`FileIcon` for PDF/ZIP), `POST /api/messages`, `loadMessagesAction`, and `markReadAction`.

### `/defense` — `(student)/defense/page.tsx` · **Defense & Grade**

Server; `force-dynamic`. Loads the student's active thesis, `DefenseFile` items, `DefenseSlot` with committee, and `GradingSession` with `DefenseMinutes`. Combines three sections in one consolidated view:

1. **Required before defense** — `DossierChecklist` (`isAdmin=false`) showing the 4 mandatory items (`Locked final thesis`, `Advisor report`, `Similarity report`, `Assignment & approval record`) and readiness summary.
2. **Defense time & room** — `ScheduleBoard` (`isAdmin=false`) showing scheduled date, 20-minute slot, room, and committee.
3. **Final grade** — Displays `finalAverage` (`/ 10`) and minutes status once `GradingSession.state === "CLOSED"`, or pending evaluation notice while open.

---

## Advisor and Committee routes `(coordinator)`

Middleware requires `COORDINATOR` or staff on `/students` and `/coordinator/messages`, and grants `COORDINATOR`, `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, and staff access to `/coordinator/schedule`.

### `/overview` — `(coordinator)/overview/page.tsx` · **Advisor Home**

Server; `force-dynamic`. Non-advisor users without `COORDINATOR` role redirect to `defaultHomePathForRoles`. For Advisors, loads `findIdentityProfile`, `listCoordinatorProposals`, `listMilestonesForCoordinator`, `loadReviewWorkspace`, and upcoming `DefenseSlot` rows. Renders three `Metric` tiles (Supervised students + `PlacesMeter`, Pending topic requests, Drafts awaiting feedback), pending proposals linking to `/students`, drafts awaiting feedback linking to `/students?tab=feedback&thesisId=...`, upcoming deadlines (`DateChip`), and upcoming defense slots linking to `/coordinator/schedule`.

### `/students` — `(coordinator)/students/page.tsx` · **My Students**

Server; `force-dynamic`. Requires `COORDINATOR` or `ADMINISTRATOR`. Loads `findIdentityProfile`, `listCoordinatorProposals`, `listMilestonesForCoordinator`, `listSupervisedThesesForCoordinator`, `loadReviewWorkspace(user, searchParams.thesisId)`, and `getMaxUploadBytes()`. Renders `StudentTable` with two tabs (`?tab=students|feedback`):

- **Requests & Students** (default): quota metrics (`PlacesMeter`), search/state filters, aligned student & proposal `Table` with DiceBear `Avatar`, and row click opening `StudentDetailInspector` in the right contextual inspector (`Approve`, `Ask for edits`, `Reject` via `DecisionPanel` + `Dialog`, plus student drafts and milestones).
- **Chapter Feedback & Deadlines** (`?tab=feedback&thesisId=<id>`): renders `StudentFeedbackPanel` combining thesis switcher, `VersionList`, `ChapterAnnotator` (`createReviewAction`), `SimilarityReport` (`runSimilarityAction`, `resolveSimilarityAction`), `LockControl` (`lockSubmissionAction`), `SupervisorReportForm` (`POST /api/supervisor-reports`), deadlines `BrailleBar`, `MilestoneList`, `DeadlineForm` (`createMilestoneAction`), and `dispatchRemindersAction`.

### `/coordinator/messages` — `(coordinator)/coordinator/messages/page.tsx` · **Advisor Messages**

Server. Renders `MessagesWorkspace` (`basePath="/coordinator/messages"`, `searchParams.c`) with `ConversationList` (`Avatar` rows, unread badges) and `ChatPanel` (draft review shortcut links directly to `/students?tab=feedback&thesisId=...`).

### `/coordinator/schedule` — `(coordinator)/coordinator/schedule/page.tsx` · **Defense** (Schedule & Grading)

Server; `force-dynamic`. Accessible to Advisors, Committee members/presidents, and Staff. Loads `slotRepository.findAll()`, `committeeRepository.findAll()`, and (when the `grading` tab is active for a slot) `gradingRepository.createOrGetSession(activeSlot.id)` (**write-on-read**). Renders `DefenseTabs` (`?tab=schedule|grading&slotId=<id>`):

- **Schedule** (`?tab=schedule`): `ScheduleBoard` (`isAdmin=false`) with direct `Grade` links to `?tab=grading&slotId=...` and a right-inspector trigger for committee rosters.
- **Grading** (`?tab=grading`, default home for Committee-only accounts): candidate selector tabs, `GradeEntry` (`submitGradeAction`), `LiveAverage` (weighted 1–10 live mean), `SessionControls` (`closeGradingSessionAction` confirmed via Thesara `Dialog`, plus print), and candidate detail inspector trigger.

---

## Staff Administration routes `(admin)`

Middleware restricts `/accounts`, `/committees`, `/admin/schedule`, `/dossiers`, and `/reports` to `ADMINISTRATOR` and `SECRETARY`.

### `/accounts` — `(admin)/accounts/page.tsx` · **Accounts** (Admin home)

Server; `force-dynamic`. Re-checks `isAdminOrSecretary`. Loads `listAllAccounts()` and renders `AccountsManager` (`Metric`, `Table`, `Person`, `StatusBadge`, edit `Dialog` calling `adminUpdateAccountAction`).

### `/committees` — `(admin)/committees/page.tsx` · **Committees**

Server; `force-dynamic`. Loads `committeeRepository.findAll()` and staff/faculty users. Renders local `CommitteeControls` (`createCommitteeAction`, president + 2 distinct members) and committee roster cards. (`deleteCommitteeAction` is exported in `src/features/defense/actions.ts` and not surfaced in UI.)

### `/admin/schedule` — `(admin)/admin/schedule/page.tsx` · **Admin Schedule**

Server; `force-dynamic`. Loads slots, committees, and verified dossiers (`dossierRepository.findAll("VERIFIED")`). Renders local `SlotScheduleControls` (`SlotEditor` -> `scheduleDefenseSlotAction`) and `ScheduleBoard` (`isAdmin=true`, reorder/delete).

### `/dossiers` — `(admin)/dossiers/page.tsx` · **Defense Dossiers**

Server; `force-dynamic`. Loads `dossierRepository.findAll()` and renders `DossierChecklist` (`isAdmin=true`: item completion toggles, `verifyDossierAction`, `returnDossierAction` with feedback `Dialog`).

### `/reports` — `(admin)/reports/page.tsx` · **Reports & Audit Log**

Server; `force-dynamic`. Aggregates thesis and defense status counts (`Metric` tiles), provides CSV and PDF exports (`/api/reports/schedule`, `/api/reports/grades`), and renders `ReportsViewer` (`src/features/reports/reports-viewer.tsx`) showing searchable/filterable `AuditEvent` history (latest 250 entries).

---

## API routes (`src/app/api`, `runtime = "nodejs"`)

- `GET|POST /api/auth/[...nextauth]` -> Auth.js handlers (public).
- `GET /api/auth/verify?token=` -> email verification callback; redirects to `/onboarding?verified=...` (public).
- `POST /api/submissions` -> `requireUser`; multipart `file`, `thesisId`, `submissionId`, `title`, `notes`, `milestoneId`; `uploadSubmissionVersion`; revalidates `/supervision` and `/students`; returns `201`.
- `POST /api/supervisor-reports` -> `requireUser`; multipart `file`, `thesisId`, `summary`; `submitSupervisorReport`; revalidates `/students` and `/defense`; returns `201`.
- `POST /api/messages` -> `requireUser`; multipart `conversationId`, `content`, `file`; `sendMessage`; returns `201`.
- `POST /api/reminders/dispatch` -> `Bearer EVENTS_INTERNAL_TOKEN` or staff/advisor session; `dispatchDueMilestoneReminders`.
- `GET /api/files/[...key]` -> `requireUser`; HMAC grant (`u`, `exp`, `sig`) + DB ownership check; streams with `private, no-store`, `nosniff`, `attachment`. See [File storage](../architecture/file-storage.md).

---

## Server actions by feature

- **identity**: `saveStudentProfileAction`, `saveCoordinatorProfileAction`, `resendConfirmationEmailAction`, `adminUpdateAccountAction`, `signOutAction`
- **proposals**: `submitProposalAction`, `reviseProposalAction`, `decideProposalAction`
- **supervision**: `createMilestoneAction`, `toggleMilestoneAction`, `deleteMilestoneAction`, `dispatchRemindersAction`
- **submissions**: `lockSubmissionAction`, `supersedeSubmissionAction` (not surfaced in UI)
- **review**: `createReviewAction`, `runSimilarityAction`, `resolveSimilarityAction`
- **messaging**: `loadMessagesAction`, `markReadAction`
- **defense**: `createCommitteeAction`, `scheduleDefenseSlotAction`, `reorderDefenseSlotsAction`, `deleteDefenseSlotAction`, `verifyDossierAction`, `returnDossierAction`, `updateDossierItemStatusAction`, `deleteCommitteeAction` (unused), `submitDossierAction` (unused)
- **grading**: `submitGradeAction`, `closeGradingSessionAction`

All use `"use server"`. Identity, proposals, supervision, submissions, review, and messaging actions wrap execution in `requireUser`/`requireRole` and `runAction`. **Defense and grading actions do not enforce authorization inside the action handler** and rely on middleware; see [Security](../security-compliance/security.md).

---

## Realtime per page

- `/proposals`: `CoordinatorDirectory` -> `capacity.changed`.
- `/messages`, `/coordinator/messages`: `ChatPanel` -> `message.created`, `message.read`, `message.typing`.
- `/coordinator/schedule?tab=grading`: no socket; server actions call `revalidatePath("/coordinator/schedule")` and `revalidatePath("/defense")`.

## Role visibility summary

| Route | Allowed roles (`canAccessPath`) |
|---|---|
| `/sign-in`, `/`, `/onboarding`, `/overview`, `/api/*` | public (`/sign-in`, `/api/auth/*`, `/api/reminders/dispatch`) or authenticated |
| `/proposals`, `/supervision`, `/defense`, `/messages` | `STUDENT`, `COORDINATOR`, `ADMINISTRATOR`, `SECRETARY` |
| `/students`, `/coordinator/messages` | `COORDINATOR`, `ADMINISTRATOR`, `SECRETARY` (`/students` also re-checks in page) |
| `/coordinator/schedule` | `COORDINATOR`, `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, `ADMINISTRATOR`, `SECRETARY` |
| `/accounts`, `/committees`, `/dossiers`, `/reports`, `/admin/*` | `ADMINISTRATOR`, `SECRETARY` (`/accounts` also re-checks in page) |

See [Architecture](../architecture/index.md), [Design system](design.md), and [Features](../features/index.md).
