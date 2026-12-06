# Component catalog

Every React component, its file, server/client boundary, props, children, and triggered actions. `src/core/ui` primitives are barrel-exported via `src/core/ui/index.ts`; feature presentation components live in `src/features/*/presentation`. Page-level placement is in [Pages](pages.md); design tokens are in [Design](design.md).

## `src/core/ui`

### `AppShell`
`app-shell.tsx`, `"use client"`. `ShellNavItem{href,label,icon}`, `ShellNavGroup{label,items}`, `userName`, `userEmail`, `roleLabel`, `demoAuthEnabled`, `navigation`, `onSignOut`, `children`. Renders mobile bar, sidebar with `BrandMark` + `THESARA` wordmark, unboxed nav sections, footer `AccountMenu`, unobstructed topbar with `PageTopbarTriggers`, `workspace-stage`, and right slide-in `InspectorDrawer`. Wraps content in `InspectorProvider`. `IconSprite` mounts at the root layout.

### `InspectorProvider` / `PageTopbarTriggers` / `InspectorDrawer`
`inspector.tsx`, `"use client"`. Context providing `{activeId, openInspector, closeInspector, topbarTriggers, setTopbarTriggers}`. `PageTopbarTriggers` registers page-level contextual buttons in the unobstructed topbar. `InspectorDrawer` renders the `400px` right slide-in panel (`id="context-inspector"`) with `Escape`-key dismissal, backdrop click close below `1200px`, and `aria-expanded` / `aria-controls`.

### `AccountMenu` / `SettingsInspectorContent`
`account-menu.tsx`, `"use client"`. `AccountMenu` renders the compact sidebar footer card (`Avatar`, display name, plain role label, and `44px` Settings gear button opening the right-side Settings inspector). `SettingsInspectorContent` renders compact `AppearanceSettings`, `/onboarding` link, optional demo account switcher (`DEMO_ACCOUNTS`), and sign-out action.

### `Avatar`
`avatar.tsx`, `"use client"`. `name`, `size="sm"|"md"|"lg"`, `className`. Builds a DiceBear 9.x Thumbs squircle SVG URL seeded only from display name (`encodeURIComponent`) and rendered with `next/image` (`unoptimized`), falling back to a styled initials squircle on client `onError`.

### `AppearanceSettings` + `useAppearance`
`appearance/state.ts`, `appearance/controls.tsx`, `"use client"`. `AppearanceState{themeMode,textSize,zoom}`, `THEME_MODES` (`light|dark`), `TEXT_SIZES` (`100|115|130`), `ZOOM_PRESETS` (`100|110|120`), `DEFAULT_APPEARANCE` (`light/100/100`), `APPEARANCE_STORAGE_KEY` (`thesara.appearance.v2`), `read/save/apply/subscribe`, `getAppearanceBootScript`. Sets `<html data-theme-mode data-text-size data-zoom>`. Supports `compact` layout inside the Settings inspector and full card layout on `/onboarding`.

### `Button`
`button.tsx`, server-safe, `forwardRef<HTMLButtonElement>`. Props extend `ButtonHTMLAttributes`. `variant` `primary|tonal|secondary|outline|ghost|danger`, `size` `sm|md|lg`, `icon`, `iconOnly`, `action` -> `data-action`, `dataId`, `label`, `type="button"`.

### `StatusBadge` / `Badge`
`status-badge.tsx`. `status: StatusKey|string`, `tone`, `label`, `children`. `StatusKey`: `submitted,approved,rejected,changes-requested,draft,needs-work,ok,pending,complete,waiting,missing,finalized,full,locked,superseded`. `Badge = StatusBadge`. Renders `<span class="badge" data-tone>`.

### `BrailleBar`, `CapacityBar`, `PlacesMeter`
`progress.tsx`. `BrailleBar{label,value,max,completed,className}` renders a `16px` square blue-dot progress track (`role="progressbar"`, `--progress`, `data-complete`). `CapacityBar{used,max}` renders advisor place usage. `PlacesMeter{used,max}` renders segmented `.places__mark[data-filled]` (`role="img"`).

### `Icon` / `IconSprite` / `FileIcon` / `BrandMark`
`icon.tsx`. `Icon{name,small}` references `<use href="#i-name">`. `IconSprite` mounts the MingCute icon symbols plus `#i-thesara-mark`. `FileIcon{fileName,mimeType}` displays typed PDF/ZIP/file icons. `BrandMark` renders the Thesara crest.

### `Dialog` / `DialogActions`
`dialog.tsx`, `"use client"`. `open`, `onClose`, `title`, `children`, `actions`, `id`, `className`. Native `<dialog>` with `showModal`, `cancel` event, and backdrop click close.

### `Panel`
`panel.tsx`, `"use client"`. `id`, `title`, `children`, `defaultCollapsed`, `className`. Collapsible `<section class="panel">`.

### `Table`
`table.tsx`. `Table{wrapClassName}`, `TableHeader`, `TableBody`, `TableRow`, `TableHead{numeric}`, `TableCell{numeric}`.

### `Person`, `Metric`, `EmptyState`, `DateChip`
`person.tsx` (`Avatar`, `name`, `sub`, `size`), `metric.tsx` (`label`, `value`, `unit`, `meter`), `empty-state.tsx` (`title`, `text`, `action`, `role="status"`), `date-chip.tsx` (`date`, `<time>`, tabular padded day + short month).

### `WorkspaceLayout` (AppShell server wrapper)
`src/features/identity/presentation/workspace-layout.tsx`, **server**. Resolves `getSessionUser()`, `findIdentityProfile`, `navigationForRoles`, `formatPrimaryRole`, `signOutAction`, and `getAuthConfig`, passing them into `AppShell`.

---

## `identity`

### `SignInForm` `"use client"`
`sign-in-form.tsx`. `SignInFormProps{googleEnabled,demoAuthEnabled,allowedDomains,callbackUrl="/"}`. Renders Thesara `BrandMark`, `THESARA` wordmark, Google Workspace OAuth trigger (`signIn("google")`), and optional local demo quick-fill buttons (`DEMO_ACCOUNTS`, password `demo123`) calling `signIn("credentials",{redirect:false})`.

### `ProfileForm` `"use client"`
`profile-form.tsx`. `ProfileFormProps{profile:IdentityProfileView, verifiedParam?}`. Renders profile fields (display name, student study group, advisor research areas + 5–7 student quota), email verification status (`resendConfirmationEmailAction`), and `AppearanceSettings`. Calls `saveStudentProfileAction` and `saveCoordinatorProfileAction`.

### `CoordinatorDirectory` `"use client"`
`coordinator-directory.tsx`. `CoordinatorDirectoryProps{initialCoordinators,proposals,hasStudentProfile}`. Renders search, open-places filter, aligned comparison `Table` with DiceBear `Avatar` and `CapacityBar`, `ProposalForm` dialogs (`submitProposalAction`, `reviseProposalAction`), and `ProposalList`. Subscribes to `capacity.changed` over Socket.IO.

### `AccountsManager` `"use client"`
`accounts-manager.tsx`. `AccountsManagerProps{accounts:AccountSummary[]}`. Renders `Metric`, `Table`, `Person`, `StatusBadge`, and account-edit `Dialog` calling `adminUpdateAccountAction`.

## `proposals`

### `ProposalForm` `"use client"`
`proposal-form.tsx`. `mode:"create"|"revise"`, `coordinatorId?`, `coordinatorName?`, `proposalId?`, `initialValues?`, `onSuccess?`, `onCancel?`. Calls `submitProposalAction` or `reviseProposalAction`.

### `ProposalList` (server-safe)
`proposal-list.tsx`. `proposals`, `perspective:"student"|"coordinator"`, `renderActions?`. Renders `.records` with `Person`, `StatusBadge`, and decision notes.

### `DecisionPanel` `"use client"`
`decision-panel.tsx`. `proposal`, `compact?`, `onDecided?`. Renders `Approve`, `Ask for edits`, and `Reject` (`Dialog` confirmation for edits/reject with reason validation) calling `decideProposalAction`.

## `supervision`

### `StudentThesisView` `"use client"`
`student/thesis-view.tsx`. Main client workspace for Student `My Thesis` (`/supervision`). Registers topbar inspector triggers (`Advisor`, `Uploaded files`, `Topic details`), renders `BrailleBar` completion track, interactive `MilestoneList`, `UploadForm`, and `VersionList` with advisor feedback.

### `StudentTable` `"use client"`
`student/table.tsx`. Main client workspace for Advisor `My Students` (`/students`). Switches between `Requests & Students` (quota `PlacesMeter`, filters, aligned `Table` opening `StudentDetailInspector` in the right inspector) and `Chapter Feedback & Deadlines` (`StudentFeedbackPanel`).

### `StudentDetailInspector` `"use client"`
`student/detail-inspector.tsx`. Right-inspector detail view for an advisor's student or proposal: metadata, `DecisionPanel`, recent draft links, milestones, and direct jump to `/students?tab=feedback&thesisId=...`.

### `StudentFeedbackPanel` `"use client"`
`student/feedback-panel.tsx`. Advisor `Chapter Feedback & Deadlines` tab combining thesis selector, `VersionList`, `ChapterAnnotator`, `SimilarityReport`, `LockControl`, `SupervisorReportForm`, deadlines `BrailleBar`, `MilestoneList`, `DeadlineForm`, and `dispatchRemindersAction`.

### `MilestoneList` `"use client"`
`milestone-list.tsx`. Supports prototype interactive `.tree-list` / `.tree-check` mode for students and deadline management mode (`canToggle`, `canDelete`, `showStudent`) for advisors. Calls `toggleMilestoneAction` and `deleteMilestoneAction`.

### `DeadlineForm` `"use client"`
`deadline-form.tsx`. `theses:SupervisedThesisOption[]`, `defaultThesisId?`, `onSuccess?`, `onCancel?`. Calls `createMilestoneAction`.

## `submissions`

### `UploadForm` `"use client"`
`upload-form.tsx`. `thesisId`, `submissionId?`, `milestones{id,title}[]`, `maxBytes`. Multipart upload to `POST /api/submissions` (PDF/ZIP).

### `VersionList` (server-safe)
`version-list.tsx`. `submissions:SubmissionView[]`, `renderActions?`. Renders `.resource-row` items with `FileIcon` (PDF/ZIP/file), `.meta-pills`, download links, and advisor feedback cards.

### `LockControl` `"use client"`
`lock-control.tsx`. `submissionId`. Locks an approved final submission via `lockSubmissionAction`.

## `review`

### `ChapterAnnotator` `"use client"`
`chapter-annotator.tsx`. `submissionId`, `version`. Records decision, comments, and up to 30 chapter/page/quote annotations via `createReviewAction`.

### `SimilarityReport` `"use client"`
`similarity-report.tsx`. `submissionId`, `latestVersion`, `isPdf`, `report:SimilarityView|null`. Runs `runSimilarityAction` and records `resolveSimilarityAction` (`ACCEPTED` / `REJECTED`).

### `SupervisorReportForm` `"use client"`
`supervisor-report-form.tsx`. `thesisId`, `maxBytes`. Uploads advisor PDF report + optional summary to `POST /api/supervisor-reports`.

## `messaging`

### `MessagesWorkspace` (server)
`messages-workspace.tsx`. `user`, `basePath`, `requestedId`. Loads inbox and messages; renders `.chat--single` when one thread exists, locked state (`Messages open after topic approval`) when none exists, `ConversationList`, and `ChatPanel`.

### `ConversationList` (server)
`conversation-list.tsx`. `conversations`, `activeId`, `basePath`. Renders thread navigation with DiceBear `Avatar`, unread `StatusBadge`, and latest message preview.

### `ChatPanel` `"use client"`
`chat-panel.tsx`. Subscribes to `conversation:<id>` (`message.created`, `message.read`, `message.typing`), renders `FileIcon` on attachments, links advisors to `/students?tab=feedback&thesisId=...`, and calls `POST /api/messages`, `loadMessagesAction`, and `markReadAction`.

### `AttachmentPicker` `"use client"`
`attachment-picker.tsx`. Client file selector validating PDF/ZIP attachment size before upload.

## `defense`

### `DefenseTabs` `"use client"`
`defense-tabs.tsx`. Unified Advisor/Committee workspace for `/coordinator/schedule` combining `Schedule` (`ScheduleBoard`) and `Grading` (`GradeEntry`, `LiveAverage`, `SessionControls`) tabs plus right-inspector triggers (`Committees`, `Candidate details`).

### `ScheduleBoard` `"use client"`
`schedule-board.tsx`. `slots:ScheduleSlotView[]`, `isAdmin=false`. Renders day-grouped 20-minute defense schedule cards with direct `Grade` links to `/coordinator/schedule?tab=grading&slotId=...`, plus admin reorder/delete controls (`reorderDefenseSlotsAction`, `deleteDefenseSlotAction`).

### `SlotEditor` `"use client"`
`slot-editor.tsx`. `Dialog` form scheduling 20-minute defense slots via `scheduleDefenseSlotAction`.

### `DossierChecklist` `"use client"`
`dossier-checklist.tsx`. `dossiers:DossierView[]`, `isAdmin=false`. Student read-only `Required before defense` 4-item checklist (`Locked final thesis`, `Advisor report`, `Similarity report`, `Assignment & approval record`) and Admin verify/return/item-toggle controls (`verifyDossierAction`, `returnDossierAction`, `updateDossierItemStatusAction`).

### Local admin page components
- `src/app/(admin)/committees/committee-controls.tsx` (`CommitteeControls` -> `createCommitteeAction`)
- `src/app/(admin)/admin/schedule/schedule-controls.tsx` (`SlotScheduleControls` -> `SlotEditor`)

## `grading`

### `GradeEntry` `"use client"`
`grade-entry.tsx`. Committee member 1–10 grade inputs calling `submitGradeAction`.

### `LiveAverage`
`live-average.tsx`. Pure weighted mean readout + `StatusBadge` (`#grade-average`).

### `SessionControls` `"use client"`
`session-controls.tsx`. Closes grading (`closeGradingSessionAction`) behind a Thesara `Dialog` confirmation, displays finalized minutes key, and triggers `window.print()`.

---

## `src/core/pdf` & Realtime client

- `src/core/pdf`: `generateAssignmentPdf` (`AssignmentPdfBuilder`), `generateDefenseMinutesDocument`. See [PDF generation](../architecture/pdf-generation.md).
- `src/core/events/client.ts`: `"use client"` Socket.IO singleton (`useChannel`, `emitTyping`).

See [Pages](pages.md), [Design](design.md), and [Validation](validation.md).
