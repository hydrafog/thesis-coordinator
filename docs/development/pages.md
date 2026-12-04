# Page and component map

Exhaustive map of every route in `src/app`, what it renders, what it loads, and which actions/realtime it triggers. Route groups `(auth)/(student)/(coordinator)/(admin)` do not change URLs. Every page sets `export const dynamic = "force-dynamic"` (re-fetch per request) except `/reports`, `/messages`, and `/coordinator/messages`. No `loading`/`error`/`not-found` boundaries. `main` id `main`. `WorkspaceLayout` (`src/features/identity/presentation/workspace-layout.tsx`, server) wraps all `(student)/(coordinator)/(admin)` + `(auth)/onboarding` with `AppShell`.

**Core UI primitives** used across pages: `Panel`, `StatusBadge`/`Badge`, `EmptyState`, `Person`, `Metric`, `PlacesMeter`, `CapacityBar`, `DateChip`, `Icon`, `Button`, `Dialog`/`DialogActions`, `Table`, `AppShell`, `IconSprite`, `AccountMenu`, `AppearanceSettings`. See [Design system](design.md).

**Feature components** (all `"use client"` unless noted; under `src/features/<f>/presentation/`):

- identity: `SignInForm`, `ProfileForm`, `CoordinatorDirectory`, `AccountsManager`, `WorkspaceLayout` (server)
- proposals: `ProposalForm`, `ProposalList`, `DecisionPanel`
- supervision: `MilestoneList`, `StudentTable`, `DeadlineForm` (inside `StudentTable`)
- submissions: `UploadForm`, `VersionList` (server), `LockControl`
- review: `ChapterAnnotator`, `SimilarityReport`, `SupervisorReportForm`
- messaging: `MessagesWorkspace` (server), `ConversationList` (server), `ChatPanel`, `AttachmentPicker`
- defense: `ScheduleBoard`, `SlotEditor`, `DossierChecklist`
- grading: `GradeEntry`, `LiveAverage`, `SessionControls`

---

## Auth routes

### `/sign-in` — `(auth)/sign-in/page.tsx` · public
Server; `force-dynamic`. Already-signed-in users redirect to `defaultHomePathForRoles`. Reads `callbackUrl`. **Components:** `main.auth-page > SignInForm` (`googleEnabled`, `demoAuthEnabled`, `allowedDomains`, `callbackUrl`). `SignInForm` renders `StatusBadge`, `Button`, email/password form, Google `signIn("google")`, demo `signIn("credentials", {email, password:"demo123"})` quick-fills (`DEMO_ACCOUNTS`). No Prisma.

### `/onboarding` — `(auth)/onboarding/page.tsx` · auth
Server. `getSessionUser`→redirect `/sign-in`. `findIdentityProfile(user.id)`. `searchParams.verified`. Wrapped in `WorkspaceLayout`. **Components:** `ProfileForm` (`profile`, `verifiedParam`) or `EmptyState`. `ProfileForm` renders `Panel`, `PlacesMeter`, `StatusBadge`, `AppearanceSettings`, `Button`; fields: display name, study group (student), research areas + quota 5–7 (coordinator), email verification state + `resendConfirmationEmailAction`. Actions: `saveStudentProfileAction`, `saveCoordinatorProfileAction`. `verified` ∈ `1|invalid|expired`.

---

## `/` — `src/app/page.tsx` · auth
Server; `force-dynamic`. `getSessionUser`→`/sign-in`; redirect `defaultHomePathForRoles`. **No components.**

## `/overview` — `(coordinator)/overview/page.tsx` · all authenticated roles
Server; `force-dynamic`. `getSessionUser`. Branches on `COORDINATOR`.

**Coordinator branch (`CoordinatorOverview`)**: `findIdentityProfile`, `listCoordinatorProposals`, `listMilestonesForCoordinator`, `prisma.defenseSlot.findMany(take 4, orderBy date,startTime)`. Renders `workspace` > `main.card`: `Metric`×3 (Supervised students + `PlacesMeter`, Pending decisions, Drafts awaiting review); "Pending proposals" list (`Person`, `StatusBadge`, `Icon`, `Link`→/students; `EmptyState`); "Next milestones" (`DateChip`, `EmptyState`); rail `Panel#defenses`. quota default 6, used 0.

**Student branch (`StudentOverview`)**: `listStudentProposals`, pick active topic (APPROVED|SUBMITTED|CHANGES_REQUESTED ?? first), `listMilestonesForThesis`, `findAssignmentForThesis`, `prisma.defenseSlot.findUnique`. Renders topic card (`StatusBadge`, Assignment PDF link, `Link`s, 3-step "Thesis progress" with `StatusBadge`, `Person`), rail `Panel#supervisor`, `Panel#deadlines`. No feature components.

---

## Student routes `(student)`

Layout `WorkspaceLayout`. Middleware `/proposals|/supervision|/defense|/results|/messages` require `STUDENT|COORDINATOR|staff`. Pages re-check auth only.

### `/proposals` — `(student)/proposals/page.tsx`
Server; `force-dynamic`. `getSessionUser`. `Promise.all(listCoordinatorDirectory(), listStudentProposals(user.id), findIdentityProfile(user.id))`. **Components:** `CoordinatorDirectory` (`initialCoordinators`, `proposals`, `hasStudentProfile`). `CoordinatorDirectory` renders: onboarding nudge, `Panel`, search input, "open places only" toggle, `CapacityBar`, `StatusBadge`, `Person`, `EmptyState`, `ProposalForm` (create, in `Dialog`), `ProposalForm` (revise, `mode="revise"`), `ProposalList`, `Link`. Realtime: own socket `capacity.changed`. Actions: `submitProposalAction`, `reviseProposalAction` (via `ProposalForm`); `DecisionPanel` not here.

### `/supervision` — `(student)/supervision/page.tsx`
Server; `force-dynamic`. `getSessionUser`. `loadStudentWorkspace(user)`, `getMaxUploadBytes()`, then `Promise.all(listMilestonesForThesis, findAssignmentForThesis, prisma.thesis.findUnique(...coordinator, proposals take 1))`. **No-thesis:** `main.card > EmptyState` + `/proposals` link. Otherwise `workspace`:
- `main.card` Topic (`StatusBadge`, title, kv Description/Objectives/Technologies; **Milestones** `MilestoneList` `canToggle`, count) 
- `main.card` Upload new draft (`UploadForm` `thesisId`,`milestones`,`maxBytes`,`submissionId=null`)
- `main.card` Versions & feedback (`VersionList` `submissions`, `renderActions` → per non-locked `UploadForm` `submissionId` in `<details>`; `version-list` server)
- rail `Panel#thesis-supervisor` (`Person`, `/messages` link) + `Panel#thesis-files` (Final thesis, Milestones counts, Signed Assignment PDF link, `/defense` link)

`POST /api/submissions` used by `UploadForm`. `Core UI`: `EmptyState`,`Panel`,`Person`,`StatusBadge`,`Icon`,`Link`.

### `/messages` — `(student)/messages/page.tsx`
Server (not `force-dynamic`). `getSessionUser`. `searchParams.c`. **Components:** `main > MessagesWorkspace` (`user`, `basePath="/messages"`, `requestedId`). `MessagesWorkspace` (server) → `ConversationList` + `ChatPanel`, or `chat--locked` empty + `/proposals`. `ChatPanel` uses `useChannel`, `emitTyping`, `AttachmentPicker`, `POST /api/messages`, `loadMessagesAction`, `markReadAction`. Realtime `message.*`. No `force-dynamic`.

### `/defense` — `(student)/defense/page.tsx`
Server; `force-dynamic`. `getSessionUser`. `prisma.studentProfile.findUnique(...theses orderBy createdAt desc, proposals take1, milestones, submissions LOCKED take1, defenseSlot.committee, defenseFile.items)`. `workspace`:
- `main.card` Defense summary (`ScheduleBoard` `isAdmin=false`, 1 slot or empty)
- `main.card` Defense dossier (`StatusBadge`, `DossierChecklist` `isAdmin=false`)
- rail `Panel#schedule-readiness` "Defense readiness" kv (Topic `StatusBadge`, Milestones, Final thesis file, Dossier)

`proposalStateToBadge`, `dossierBadge`. `ScheduleBoard` renders `EmptyState`,`StatusBadge`,`Button`,`Icon`. `DossierChecklist` renders `Person`,`StatusBadge`,`Button`,`Dialog`,`EmptyState`; student items read-only; no `force-dynamic`... actually it is `force-dynamic`. Actions in `DossierChecklist` (student none; admin-only paths).

### `/results` — `(student)/results/page.tsx`
Server; `force-dynamic`. `getSessionUser`. `prisma.studentProfile.findUnique(...defenseSlot.committee, gradingSession.grades, gradingSession.minutes)`. `workspace`:
- `main.card` Defense outcome (`StatusBadge` Finalized/Pending; final average `finalAverage.toFixed(2)` + "Final grade out of 10", else `EmptyState`)
- rail `Panel#my-grade-status` "Evaluation" kv (Status, Thesis, Committee, Defense date, Calculation "Committee average")

No feature components. Final shown only when `state==="CLOSED"`.

---

## Coordinator routes `(coordinator)`

Layout `WorkspaceLayout`. Middleware `/students|/review|/coordinator*` require `COORDINATOR|staff`; `/gradebook` `COMMITTEE_*|COORDINATOR|staff`.

### `/students` — `(coordinator)/students/page.tsx`
Server; `force-dynamic`. Requires `COORDINATOR|ADMINISTRATOR`. `Promise.all(findIdentityProfile, listCoordinatorProposals, listMilestonesForCoordinator, listSupervisedThesesForCoordinator)`. No `coordinatorProfile` → `EmptyState` + `/onboarding`. **Components:** `StudentTable` (`proposals`,`milestones`,`supervisedTheses`,`quota`,`acceptedCount`). `StudentTable` renders `Panel`,`Metric`,`PlacesMeter`,`Table`,`StatusBadge`,`Person`,`DateChip`,`MilestoneList`,`EmptyState`,`Button`,`Dialog`,`DialogActions`,`Icon`,`Link`, filters, **`DecisionPanel`** (`proposal`,`compact`), **`DeadlineForm`** (`theses`,`defaultThesisId`); actions `createMilestoneAction`,`toggleMilestoneAction`,`deleteMilestoneAction`,`dispatchRemindersAction`; `DecisionPanel` → `decideProposalAction`. Proposal `renderActions` revision link. `MilestoneList canToggle canDelete showStudent`.

### `/review` — `(coordinator)/review/page.tsx`
Server; `force-dynamic`. Requires `COORDINATOR`. `searchParams.thesisId`. `loadReviewWorkspace(user, thesisId)`. `getMaxUploadBytes`. `workspace`:
- `main.card` selected thesis (`VersionList` `submissions`, `renderActions` → `ChapterAnnotator` (`submissionId`,`version`, in `<details>`, not when locked/no version); `SimilarityReport` (`submissionId`,`latestVersion`,`isPdf`,`report`); `LockControl` `submissionId` when `state!="LOCKED" && reviewState=="approved"`; `EmptyState` no selected)
- `main.card` Coordinator report (`StatusBadge`, record, download link, `SupervisorReportForm` `thesisId`,`maxBytes` when no blockers; blocker list)
- rail `Panel#review-summary`, `Panel#review-students`

Actions: `createReviewAction`,`runSimilarityAction`,`resolveSimilarityAction`,`lockSubmissionAction`, `POST /api/supervisor-reports`. `Core UI`: `EmptyState`,`Icon`,`Panel`,`StatusBadge`,`Link`. `formatDateTime`. Similarity shown for any version incl. ZIP flag `isPdf`, but check requires PDF.

### `/gradebook` — `(coordinator)/gradebook/page.tsx`
Server; `force-dynamic`. `searchParams.slotId`. `slotRepository.findAll()`; active = match or first; `gradingRepository.createOrGetSession(activeSlot.id)` (**write-on-read**). `workspace`:
- `main.card` Committee grading (`StatusBadge` Grades locked/Live session; `EmptyState` no slots / no committee; candidate `tabs` `Link`→`?slotId=`; `GradeEntry` `gradingSessionId`,`members`,`isClosed`,`key=session.id`; `SessionControls` `gradingSessionId`,`isClosed`,`canClose`,`minutesKey`,`key`)
- rail `Panel#grade-average-panel` `LiveAverage` (`average`,`formatted`,`isClosed`,`totalGradesEntered`,`expectedGradesCount`); `Panel#grade-candidate`

`CommitteeMemberGradeRow` from `committee.members`. `computeLiveMean`. Actions `submitGradeAction`,`closeGradingSessionAction`. `SessionControls` `window.confirm`, `window.print`. No page-level role re-check (middleware only).

### `/coordinator/schedule` — `(coordinator)/coordinator/schedule/page.tsx`
Server; `force-dynamic`. `slotRepository.findAll()`. `workspace`: `main.card` `ScheduleBoard` `isAdmin=false`; rail `Panel#schedule-committees`,`Panel#schedule-format`. No page-level check.

### `/coordinator/messages` — `(coordinator)/coordinator/messages/page.tsx`
Server. `getSessionUser`. `searchParams.c`. `main > MessagesWorkspace` (`basePath="/coordinator/messages"`). Middleware `/coordinator*`. Not `force-dynamic`.

---

## Admin routes `(admin)`

Layout `WorkspaceLayout`. Middleware `/accounts|/committees|/dossiers|/reports|/admin*` require `ADMINISTRATOR|SECRETARY`. Nav adds Administration group.

### `/accounts` — `(admin)/accounts/page.tsx`
Server; `force-dynamic`. `getSessionUser` + `isAdminOrSecretary`. `listAllAccounts()`. `main > AccountsManager` `accounts`. `AccountsManager` renders `Metric`,`Table`,`Person`,`StatusBadge`,`Button`,`Dialog`,`DialogActions`; edit status + roles `adminUpdateAccountAction`; `ALL_ROLES`; `AccountStatus`.

### `/committees` — `(admin)/committees/page.tsx`
Server; `force-dynamic`. `Promise.all(committeeRepository.findAll(), prisma.user.findMany(...))`. `workspace`: `main.card` `CommitteeControls` (**local** `committee-controls.tsx`, `users`, `Button`,`Dialog`; `createCommitteeAction`; name + president + 2 distinct members; `EmptyState` fallback); page list renders each committee with member `Person`,`StatusBadge`; rail `Panel#committees-summary`. No page-level check (middleware). `deleteCommitteeAction` is exported by `src/features/defense/actions.ts` but **not wired to any component**.

### `/admin/schedule` — `(admin)/admin/schedule/page.tsx`
Server; `force-dynamic`. `Promise.all(slotRepository.findAll(), committeeRepository.findAll(), dossierRepository.findAll(VERIFIED))`. `workspace`: `main.card` `SlotScheduleControls` (**local** `schedule-controls.tsx`, `committees`,`verifiedTheses`,`Button`,`SlotEditor`,`+ Add 20-min Slot`) + `ScheduleBoard isAdmin=true`; rail `Panel#schedule-committees`,`Panel#schedule-format`. No page-level check. `SlotEditor` (`isOpen`,`onClose`,`committees`,`verifiedTheses`,`Dialog`,`Button`; date/time/room/committee/thesis; `scheduleDefenseSlotAction`).

### `/dossiers` — `(admin)/dossiers/page.tsx`
Server; `force-dynamic`. `dossierRepository.findAll()`. `workspace`: `main.card` `DossierChecklist isAdmin=true`; rail `Panel#dossier-summary`. No page-level check. Admin `DossierChecklist`: verify/return + item toggle + return `Dialog`. Actions `verifyDossierAction`,`returnDossierAction`,`updateDossierItemStatusAction`. `submitDossierAction` is exported but not wired to any component.

### `/reports` — `(admin)/reports/page.tsx`
`export default function Page() { return null; }`. No data. Middleware staff-only. No components.

---

## API routes (`src/app/api`, all `runtime="nodejs"`, `errorResponse`)

- `GET|POST /api/auth/[...nextauth]` → `handlers`. Public.
- `GET /api/auth/verify?token=` → verification-token flow; redirects `/onboarding?verified=...`. Public.
- `POST /api/submissions` → `requireUser`; multipart `file`,`thesisId`,`submissionId`,`title`,`notes`,`milestoneId`; `uploadSubmissionVersion`; `revalidatePath`; `201`.
- `POST /api/supervisor-reports` → `requireUser`; multipart `file`,`thesisId`,`summary`; `submitSupervisorReport`; `revalidatePath("/review")`; `201`.
- `POST /api/messages` → `requireUser`; multipart `conversationId`,`content`,`file`; `sendMessage`; `201`.
- `POST /api/reminders/dispatch` → public route; `Bearer EVENTS_INTERNAL_TOKEN` **or** staff/coordinator session; `dispatchDueMilestoneReminders`. Called by external scheduler; `dispatchRemindersAction` server action equivalent.
- `GET /api/files/[...key]` → `requireUser`; `u` + `exp` + `sig` HMAC; ownership; stream; `private,no-store`,`nosniff`,`attachment`. See [File storage](../architecture/file-storage.md).

---

## Server actions by feature

- **identity**: `saveStudentProfileAction`, `saveCoordinatorProfileAction`, `resendConfirmationEmailAction`, `adminUpdateAccountAction`, `signOutAction`
- **proposals**: `submitProposalAction`, `reviseProposalAction`, `decideProposalAction`
- **supervision**: `createMilestoneAction`, `toggleMilestoneAction`, `deleteMilestoneAction`, `dispatchRemindersAction`
- **submissions**: `lockSubmissionAction`, `supersedeSubmissionAction` (unused in UI; `LockControl` only locks)
- **review**: `createReviewAction`, `runSimilarityAction`, `resolveSimilarityAction`, (+ `POST /api/supervisor-reports`)
- **messaging**: `loadMessagesAction`, `markReadAction`, (+ `POST /api/messages`)
- **defense**: `createCommitteeAction`, `scheduleDefenseSlotAction`, `reorderDefenseSlotsAction`, `deleteDefenseSlotAction`, `verifyDossierAction`, `returnDossierAction`, `updateDossierItemStatusAction`, `deleteCommitteeAction` (unused), `submitDossierAction` (unused)
- **grading**: `submitGradeAction`, `closeGradingSessionAction`

All `"use server"`. Identity/supervision use `requireUser`+`requireRole`+`runAction`. **Defense and grading actions do not authenticate or authorize inside the handler** (rely on middleware); grading returns `{success,...}` not `ActionResult`. See [Security](../security-compliance/security.md).

---

## Realtime per page

- `/proposals`: `CoordinatorDirectory` → `capacity.changed`.
- `/messages`, `/coordinator/messages`: `ChatPanel` → `message.created`,`message.read`,`message.typing`.
- `/gradebook`: **no socket** (server-revalidate `revalidatePath` after actions; `LiveAverage` is pure).
- Others: none. `defense.slot.changed`/`gradebook.*` not emitted. See [Real-time events](../architecture/realtime.md).

## Role visibility summary

| Page | Roles |
|---|---|
| `/sign-in`, `/`, `/onboarding`, `/overview`, `/api/*` | open/all |
| `/proposals`,`/supervision`,`/defense`,`/results`,`/messages` | student + coordinator + staff |
| `/students`,`/review`,`/coordinator/*` | coordinator + staff; `/review` + `/students` re-check; `/review` coordinator-only |
| `/gradebook` | committee + coordinator + staff |
| `/accounts`,`/committees`,`/dossiers`,`/reports`,`/admin/*` | administrator + secretary; `/accounts` re-checks |

See [Architecture](../architecture/index.md), [Design system](design.md), [Features](../features/index.md).
