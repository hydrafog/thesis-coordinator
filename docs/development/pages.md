# Page and component map

Exhaustive map of every route in `src/app`, its topbar context, data loaders, components, server actions, and realtime channels. Route groups `(auth)`, `(student)`, `(coordinator)`, and `(admin)` share `WorkspaceLayout`, `loading.tsx`, and `error.tsx` without changing URLs. Every data page sets `export const dynamic = "force-dynamic"` except `/messages` and `/coordinator/messages`.

For full component props and module splits see [Component catalog](components.md), and for visual tokens see [Design system](design.md).

## Auth and entry routes

- **`/`** (`src/app/page.tsx`): redirects unauthenticated visitors to `/sign-in` and signed-in users to `defaultHomePathForRoles` (`/accounts`, `/overview`, `/coordinator/schedule?tab=grading`, or `/supervision`).
- **`/sign-in`** (`(auth)/sign-in/page.tsx`, public): renders centered Thesara `SignInForm` in a single editorial card with optional Google Workspace OAuth, credentials login, and 2x2 demo quick-fill roles.
- **`/onboarding`** (`(auth)/onboarding/page.tsx`, authenticated): full-width `ProfileForm` for display name, study group, advisor research areas and 5–7 quota, email verification (`?verified=1|invalid|expired`), display preferences card, and topbar `Account summary` right-inspector trigger.

## Student routes `(student)`

Middleware allows `STUDENT`, `COORDINATOR`, `ADMINISTRATOR`, and `SECRETARY` on `/supervision`, `/proposals`, `/messages`, and `/defense`.

- **`/supervision`** — **My Thesis** (Student home): topbar subtitle `Welcome back, <firstName>`, triggers `Alerts (N)` and `Advisor`. Loads `loadStudentWorkspace`, `listStudentProposals`, `listMilestonesForThesis`, `findAssignmentForThesis`, `findThesisDetail`, and `findIdentityProfile`. Renders `StudentThesisView` (milestone tree card with `BrailleBar`, `Topic details` inspector, and `Uploaded drafts & feedback` with `NewDraftButton` / `VersionList`) or `Start your thesis` guidance when no thesis is approved yet.
- **`/proposals`** — **Find an Advisor**: topbar subtitle `Choose an advisor with open student spots` and primary action `Back to My Thesis`. Renders `CoordinatorDirectory` with search, open-spots filter, aligned advisor table, `ProposalForm` dialogs, and Socket.IO `capacity.changed` subscription.
- **`/messages`** — **Messages**: topbar subtitle `Direct messages with your advisor`, trigger `Alerts`. Renders `MessagesWorkspace` (`basePath="/messages"`) with `.chat--single` layout, `<Person>` chat header, `Thesis and files` right-inspector drawer, and Socket.IO `conversation:<id>` updates.
- **`/defense`** — **Defense & Grade**: topbar subtitle `Required final items, defense slot, and final grade`. Consolidates `Required before defense` (`DossierChecklist` `isAdmin=false`), `Defense time & room`, and `Final grade` + Official Minutes download link.

## Advisor and Committee routes `(coordinator)`

Middleware requires `COORDINATOR` or staff on `/students` and `/coordinator/messages`, and grants `COORDINATOR`, `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, and staff access to `/coordinator/schedule`.

- **`/overview`** — **Home** (Advisor home): topbar subtitle `Pending topic requests and upcoming student deadlines`, triggers `Alerts (N)` and `Deadlines`. Renders three prototype cards: plain `.metrics` (`Current students`, `Requests to review`, `Open deadlines`), `Requests awaiting decision` (`View details` opens the proposal right inspector directly on `/overview`), and `Upcoming student deadlines` (`DateChip`).
- **`/students`** — **My Students**: topbar subtitle `Topic requests, active students, chapter feedback, and deadlines`, triggers `Alerts (N)` and `Deadlines`. Renders `StudentTable` switching between `Requests & Students` (aligned table + `StudentDetailInspector`) and `Chapter Feedback & Deadlines` (`?tab=feedback&thesisId=<id>` with `StudentFeedbackPanel`, `ChapterAnnotator`, `SimilarityReport`, `LockControl`, `SupervisorReportForm`, `BrailleBar`, `MilestoneList`, and `DeadlineForm`).
- **`/coordinator/messages`** — **Messages**: topbar subtitle `Private supervision messages with your students`, trigger `Alerts`. Renders `MessagesWorkspace` (`basePath="/coordinator/messages"`) with clean `Avatar` + name thread buttons, `<Person>` chat header, and `Thesis and files` right inspector.
- **`/coordinator/schedule`** — **Defense**: topbar subtitle `End-of-term defense schedule and committee grading`. Renders `DefenseTabs` (`?tab=schedule|grading&slotId=<id>`): `Schedule` tab mounts `Committees` inspector trigger and `ScheduleBoard`; `Grading` tab (default home for Committee-only accounts) mounts `Candidate details` trigger, `GradeEntry`, `LiveAverage`, and `SessionControls` (`Dialog` confirmation).

## Staff Administration routes `(admin)`

Middleware restricts `/accounts`, `/committees`, `/admin/schedule`, `/dossiers`, and `/reports` to `ADMINISTRATOR` and `SECRETARY`. Every admin page uses full-width `.stack` layouts matching the Thesara prototype without legacy side rails.

- **`/accounts`** — **Accounts** (Admin home): topbar subtitle `User accounts, roles, and access status`. Renders card-wrapped metrics (`Total accounts`, `Active`, `Students`, `Advisors`), single-row `.toolbar` filters, aligned `AccountsTable`, and `AccountEditDialog` (`adminUpdateAccountAction`).
- **`/committees`** — **Committees**: topbar subtitle `Examination committees and faculty assignments`. Renders card-wrapped metrics (`Committees`, `Assigned members`, `Scheduled slots`), `CommitteeControls` (`createCommitteeAction`, `deleteCommitteeAction`), and committee member cards.
- **`/admin/schedule`** — **Defense schedule**: topbar subtitle `20-minute defense sessions and room assignments`, topbar trigger `Committees`. Renders card-wrapped metrics (`Scheduled slots`, `Committees`, `Ready to schedule`), `SlotScheduleControls` (`SlotEditor` -> `scheduleDefenseSlotAction`), and `ScheduleBoard` (`isAdmin=true`).
- **`/dossiers`** — **Defense dossiers**: topbar subtitle `Defense dossier review and verification`. Renders card-wrapped metrics (`Total dossiers`, `Verified`, `Awaiting review`, `Returned`) and `DossierChecklist` (`isAdmin=true`).
- **`/reports`** — **Reports & audit log**: topbar subtitle `Lifecycle counts, exports, and audit log`. Renders a balanced 2x3 card-wrapped `.metrics--3` grid, CSV/PDF export records (`/api/reports/schedule`, `/api/reports/grades`), and `ReportsViewer` with single-row `.toolbar` search/filter controls and latest 250 `AuditEvent` records.

## API routes (`src/app/api`, `runtime = "nodejs"`)

- `GET|POST /api/auth/[...nextauth]` -> Auth.js handlers (public).
- `GET /api/auth/verify?token=` -> email verification callback redirecting to `/onboarding?verified=...` (public).
- `POST /api/submissions` -> `requireUser`; multipart thesis draft upload (`201`).
- `POST /api/supervisor-reports` -> `requireUser`; multipart advisor report upload (`201`).
- `POST /api/messages` -> `requireUser`; multipart chat message and optional attachment (`201`).
- `POST /api/reminders/dispatch` -> `Bearer EVENTS_INTERNAL_TOKEN` or staff/advisor session.
- `GET /api/files/[...key]` -> `requireUser`; HMAC grant + DB ownership check streaming private objects.
- `GET /api/reports/schedule` and `GET /api/reports/grades` -> staff CSV and PDF report exports.

## Server actions by feature

- **identity**: `saveStudentProfileAction`, `saveCoordinatorProfileAction`, `resendConfirmationEmailAction`, `adminUpdateAccountAction`, `signOutAction`
- **proposals**: `submitProposalAction`, `reviseProposalAction`, `decideProposalAction`
- **supervision**: `createMilestoneAction`, `toggleMilestoneAction`, `deleteMilestoneAction`, `dispatchRemindersAction`
- **submissions**: `lockSubmissionAction`, `supersedeSubmissionAction` (not surfaced in UI)
- **review**: `createReviewAction`, `runSimilarityAction`, `resolveSimilarityAction`
- **messaging**: `loadMessagesAction`, `markReadAction`
- **defense**: `createCommitteeAction`, `deleteCommitteeAction`, `scheduleDefenseSlotAction`, `reorderDefenseSlotsAction`, `deleteDefenseSlotAction`, `verifyDossierAction`, `returnDossierAction`, `updateDossierItemStatusAction`, `submitDossierAction` (unused)
- **grading**: `submitGradeAction`, `closeGradingSessionAction`

## Role visibility summary

| Route | Allowed roles (`canAccessPath`) |
|---|---|
| `/sign-in`, `/`, `/onboarding`, `/overview`, `/api/*` | public (`/sign-in`, `/api/auth/*`, `/api/reminders/dispatch`) or authenticated |
| `/proposals`, `/supervision`, `/defense`, `/messages` | `STUDENT`, `COORDINATOR`, `ADMINISTRATOR`, `SECRETARY` |
| `/students`, `/coordinator/messages` | `COORDINATOR`, `ADMINISTRATOR`, `SECRETARY` |
| `/coordinator/schedule` | `COORDINATOR`, `COMMITTEE_MEMBER`, `COMMITTEE_PRESIDENT`, `ADMINISTRATOR`, `SECRETARY` |
| `/accounts`, `/committees`, `/dossiers`, `/reports`, `/admin/*` | `ADMINISTRATOR`, `SECRETARY` |

See [Architecture](../architecture/index.md), [Design system](design.md), and [Features](../features/index.md).
