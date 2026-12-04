# Component catalog

Every React component, its file, server/client, props, children, and triggered actions. `src/core/ui` primitives are barrel-exported; `src/features/*/presentation`. Page-level placement is in [Pages](pages.md); design tokens in [Design](design.md). 27 feature-presentation components (23 `"use client"` + 4 server); 17 `src/core/ui` modules.

## `src/core/ui`

### `Button`
`button.tsx`, server-safe, `forwardRef<HTMLButtonElement>`. Props extend `ButtonHTMLAttributes`. `variant` `primary|secondary|outline|ghost|danger`, `size` `sm|md|lg`, `icon`, `iconOnly`, `action`→`data-action`, `dataId`, `label`, `type="button"`. `Badge`? no.

### `StatusBadge` / `Badge`
`status-badge.tsx`. `status: StatusKey|string`, `tone`, `label`, `children`. `StatusKey`: `submitted,approved,rejected,changes-requested,draft,needs-work,ok,pending,complete`. `STATUS_MAP`. `Badge=StatusBadge`. `<span class=badge data-tone>`.

### `Dialog`
`dialog.tsx`, `"use client"`. `open`, `onClose`, `title`, `children`, `actions`, `id`, `className`. Native `<dialog>` `showModal`; `cancel`; backdrop. `DialogActions{children,className}`. `Icon`. **`Panel`** uses `Icon`.

### `Panel`
`panel.tsx`, `"use client"`. `id`, `title`, `children`, `defaultCollapsed`, `className`. Collapsible `<button>` + `Icon`. `<section class=panel>`.

### `Table`
`table.tsx`. `Table{wrapClassName}`, `TableHeader`, `TableBody`, `TableRow`, `TableHead{numeric}`, `TableCell{numeric}`. `...` passthrough.

### `Icon` / `IconSprite`
`icon.tsx`. `name`, `small`, `...SVGProps`, `<use href="#i-name">`. `IconSprite` renders 22 `<symbol>`s (see [Design](design.md)).

### `Metric`
`metric.tsx`. `label`, `value`, `unit`, `meter`, `...div`. `.metric`.

### `EmptyState`
`empty-state.tsx`. `title`, `text`, `action`, `role="status"`, `...div`.

### `Person`
`person.tsx`. `name`, `sub`, `avatar`, initials. `.person`.

### `DateChip`
`date-chip.tsx`. `date:string|Date`, `<time>`, ISO, padded day + `en-US` short month, `--/---`. `.date-chip`.

### `CapacityBar`
`progress.tsx`. `used`, `max`, `role="progressbar"`, `--progress`, `N of M places filled`, `...div`.

### `PlacesMeter`
`progress.tsx`. `used`, `max`, `role="img"`, segmented `.places__mark[data-filled]`, `...div`.

### `AppearanceSettings` + `useAppearance`
`appearance.ts`, `appearance-controls.tsx`, `"use client"`. `AppearanceState{themeMode,accent,zoom}`, `THEME_MODES`, `ACCENTS`, `ZOOM_PRESETS`, `DEFAULT_APPEARANCE`, `APPEARANCE_STORAGE_KEY`, `read/save/apply/subscribe`, `getAppearanceBootScript`. Sets `<html data-theme-mode/data-accent/data-zoom>`.

### `AccountMenu`
`account-menu.tsx`, `"use client"`. `userName`, `userEmail`, `roleLabel`, `demoAuthEnabled`, `onSignOut`, `onNavigate`. `Link` `/onboarding`; sign-out form; demo switch; `Icon`; `Button`.

### `AppShell`
`app-shell.tsx`, `"use client"`. `ShellNavItem{href,label,icon}`, `ShellNavGroup{label,items}`, `userName`, `userEmail`, `roleLabel`, `demoAuthEnabled`, `navigation`, `onSignOut`, `children`. `ROUTE_TITLES`, `nav-open`, `aria-current`, `AccountMenu`, `Icon`, `Button`. `IconSprite` mounted at root separately.

### `AppShell` wrapper `WorkspaceLayout`
`src/features/identity/presentation/workspace-layout.tsx`, **server**. `{children}`; `getSessionUser`→`/sign-in`; `findIdentityProfile`; `navigationForRoles`,`formatPrimaryRole`,`signOutAction`,`getAuthConfig`. Renders `AppShell`. (Not in `src/core/ui`.)

---

## `identity`

### `SignInForm` `"use client"`
`sign-in-form.tsx`. `SignInFormProps{googleEnabled,demoAuthEnabled,allowedDomains,callbackUrl="/"}`. `<section.card.auth-card>`, `StatusBadge`, `Button`, email/password `<form noValidate>`, `role="alert"`. `signIn("credentials",{redirect:false})`, `signIn("google")` (`next-auth/react`); `router.push/refresh`. Demo `DEMO_ACCOUNTS` + `DEMO_LOCAL_PASS`. Not a server action. No socket.

### `ProfileForm` `"use client"`
`profile-form.tsx`. `ProfileFormProps{profile:IdentityProfileView, verifiedParam?}`. `Panel`,`PlacesMeter`,`StatusBadge`,`AppearanceSettings`,`Button`. Fields: name, study group, research areas, quota 5–7, email-verify. `saveStudentProfileAction`,`saveCoordinatorProfileAction`,`resendConfirmationEmailAction`. `useAppearance`.

### `CoordinatorDirectory` `"use client"`
`coordinator-directory.tsx`. `CoordinatorDirectoryProps{initialCoordinators,proposals,hasStudentProfile}`. `Panel`,`CapacityBar`,`Person`,`StatusBadge`,`EmptyState`,`Button`,`Dialog`,`Link`,`ProposalForm`,`ProposalList`. Search, open-only filter. **Own socket.io `io`** + `capacity.changed`. `submitProposalAction`/`reviseProposalAction` via `ProposalForm`. `proposalStateToBadge`. `formatDateTime`.

### `AccountsManager` `"use client"`
`accounts-manager.tsx`. `AccountsManagerProps{accounts:AccountSummary[]}`. `Metric`,`Table`,`Person`,`StatusBadge`,`Button`,`Dialog`,`DialogActions`. `ALL_ROLES`,`AccountStatus`. `adminUpdateAccountAction`. No socket.

## `proposals`

### `ProposalForm` `"use client"`
`proposal-form.tsx`. `mode:"create"|"revise"`, `coordinatorId?`, `coordinatorName?`, `proposalId?`, `initialValues?`, `onSuccess?`,`onCancel?`. `<form>`,`Button`,`DialogActions`. title/description/objectives/technologies. `submitProposalAction`,`reviseProposalAction`. (`Dialog` supplied by caller.)

### `ProposalList` (server)
`proposal-list.tsx`. `proposals`, `perspective:"student"|"coordinator"`, `renderActions?`. `EmptyState`,`Person`,`StatusBadge`. `proposalStateToBadge`,`formatDateTime`. `.records`.

### `DecisionPanel` `"use client"`
`decision-panel.tsx`. `proposal`, `compact?`, `onDecided?`. `Button`,`Dialog`,`DialogActions`,`Icon`. decision `APPROVED|CHANGES_REQUESTED|REJECTED`, reason. `decideProposalAction`. white-text primary Approve.

## `supervision`

### `MilestoneList` `"use client"`
`milestone-list.tsx`. `milestones`, `canToggle=true`, `canDelete=false`, `showStudent=false`. `Button`,`DateChip`,`EmptyState`,`Icon`,`StatusBadge`. `toggleMilestoneAction`,`deleteMilestoneAction`. `classifyMilestoneUrgency`. `router.refresh`, `useTransition`.

### `StudentTable` `"use client"`
`student-table.tsx`. `proposals`,`milestones`,`supervisedTheses`,`quota`,`acceptedCount`. `Panel`,`Metric`,`PlacesMeter`,`Table`,`StatusBadge`,`Person`,`DateChip`,`MilestoneList`,`EmptyState`,`Button`,`Dialog`,`DialogActions`,`Icon`,`Link`,`DecisionPanel`,`DeadlineForm`. filters; `createMilestoneAction`,`toggleMilestoneAction`,`deleteMilestoneAction`,`dispatchRemindersAction`. `formatDateTime`.

### `DeadlineForm` `"use client"`
`deadline-form.tsx`. `theses:SupervisedThesisOption[]`, `defaultThesisId?`, `onSuccess?`,`onCancel?`. `Button`,`DialogActions`. `createMilestoneSchema`. `createMilestoneAction`. (Rendered in `StudentTable` `Dialog`.)

## `submissions`

### `UploadForm` `"use client"`
`upload-form.tsx`. `thesisId`, `submissionId?`, `milestones{id,title}[]`, `maxBytes`. `<form>`,`Button`. `POST /api/submissions`. PDF/ZIP. title/notes/milestone. `formatFileSize`. `router.refresh`.

### `VersionList` (server)
`version-list.tsx`. `submissions:SubmissionView[]`, `renderActions?`. `EmptyState`,`StatusBadge`. versions + reviews + annotations. `DECISION_STATUS`,`formatFileSize`,`formatDateTime`. Download links. (locked/superseded badges).

### `LockControl` `"use client"`
`lock-control.tsx`. `submissionId`. `Button`. `window.confirm`. `lockSubmissionAction`. `router.refresh`.

## `review`

### `ChapterAnnotator` `"use client"`
`chapter-annotator.tsx`. `submissionId`, `version`. `<form>`,`Button`. decision + comments + annotations (chapter,page,quote,comment). `createReviewAction`. `router.refresh`.

### `SimilarityReport` `"use client"`
`similarity-report.tsx`. `submissionId`, `latestVersion`, `isPdf`, `report:SimilarityView|null`. `Button`,`StatusBadge`. `runSimilarityAction`,`resolveSimilarityAction`. score, top matches, resolution notes. `PENDING/COMPLETED/FAILED`. `ACCEPTED/REJECTED`.

### `SupervisorReportForm` `"use client"`
`supervisor-report-form.tsx`. `thesisId`, `maxBytes`. `<form>`,`Button`. PDF + optional summary ≤1000. `POST /api/supervisor-reports`. `router.refresh`.

## `messaging`

### `MessagesWorkspace` (server)
`messages-workspace.tsx`. `user`, `basePath`, `requestedId`. `loadInbox`,`loadMessages`. `ConversationList`,`ChatPanel`,`Link`. empty `chat--locked`. `getMaxUploadBytes`. (No `"use client"`.)

### `ConversationList` (server)
`conversation-list.tsx`. `conversations`, `activeId`, `basePath`. `<nav>`,`StatusBadge`,`Link`. unread count, last preview, `initialsOf`. (`?c=`.)

### `ChatPanel` `"use client"`
`chat-panel.tsx`. `conversationId`, `currentUserId`, `counterpartName`, `thesisTitle`, `initialMessages`, `maxBytes`. `AttachmentPicker`,`Button`,`Icon`. `useChannel`(`conversation:<id>`); `emitTyping`; `message.created/read/typing`; `loadMessagesAction`,`markReadAction`; `POST /api/messages`. `mergeMessages`,`markMessagesRead`,`deliveryStateOf`. `TYPING_IDLE_MS=2000`,`TYPING_EXPIRY_MS=4000`. `aria-live`. `formatClock`. `formatFileSize`.

### `AttachmentPicker` `"use client"`
`attachment-picker.tsx`. `id`, `file:File|null`, `maxBytes`, `disabled?`, `onChange`, `onError`. `Button`,`Icon`. `formatFileSize`. `clear`. `role="alert"`.

## `defense`

### `ScheduleBoard` `"use client"`
`schedule-board.tsx`. `slots:ScheduleSlotView[]`, `isAdmin=false`. `EmptyState`,`StatusBadge`,`Button`,`Icon`. day groups; `reorderDefenseSlotsAction`,`deleteDefenseSlotAction`. `window.confirm`. `ScheduleSlotView`.

### `SlotEditor` `"use client"`
`slot-editor.tsx`. `isOpen`, `onClose`, `committees{id,name}[]`, `verifiedTheses{id,title,studentName}[]`. `Dialog`,`Button`,`<form>`. date/time(default 09:00)/room/committee/thesis. `scheduleDefenseSlotAction`.

### `DossierChecklist` `"use client"`
`dossier-checklist.tsx`. `dossiers:DossierView[]`, `isAdmin=false`. `EmptyState`,`Person`,`StatusBadge`,`Button`,`Dialog`. item toggle, verify, return `Dialog` + `textarea#return-feedback`. `verifyDossierAction`,`returnDossierAction`,`updateDossierItemStatusAction`. `canVerifyDossier`. `MANDATORY_DOSSIER_TYPES`.

### Local page components
`src/app/(admin)/committees/committee-controls.tsx` `CommitteeControls{users}` `"use client"` `Button`,`Dialog`,`createCommitteeAction`. `src/app/(admin)/admin/schedule/schedule-controls.tsx` `SlotScheduleControls{committees,verifiedTheses}` `"use client"` `Button`,`SlotEditor`,`+ Add 20-min Slot`. **Not** in `src/features/defense/presentation`.

## `grading`

### `GradeEntry` `"use client"`
`grade-entry.tsx`. `gradingSessionId`, `members:CommitteeMemberGradeRow[]`, `isClosed`, `onGradeSubmitted?`. `Person`,`Button`,`<form>`. `input[type=number min=1 max=10 step=.01]`. `submitGradeAction`. `CommitteeMemberGradeRow{memberId,name,role,currentGrade,criterion?,weight?}`.

### `LiveAverage` `"use client"`
`live-average.tsx`. `average`, `formatted`, `isClosed`, `totalGradesEntered`, `expectedGradesCount`. pure display + `StatusBadge`. `<p id=grade-average>`. **No socket.**

### `SessionControls` `"use client"`
`session-controls.tsx`. `gradingSessionId`, `isClosed`, `canClose`, `minutesKey?`, `onSessionClosed?`. `Button`. `closeGradingSessionAction` + `window.confirm`; `window.print`. `Archive key`. No socket.

---

## `src/core/pdf`

`AssignmentDocument` (server, not used to render PDF); `generateAssignmentPdf`; `AssignmentPdfBuilder`. `DefenseMinutesDocument` (not rendered); `generateDefenseMinutesDocument`. See [PDF generation](../architecture/pdf-generation.md).

## Realtime client

`src/core/events/client.ts` `"use client"` `useChannel`,`emitTyping`. Socket singleton. Used by `ChatPanel`; `CoordinatorDirectory` own `io`.

## Map summary

Per-page placement → [Pages](pages.md). Server actions → [Pages](pages.md#server-actions-by-feature) + [Validation](validation.md). Core UI props → [Design](design.md).
