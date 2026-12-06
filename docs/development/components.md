# Component catalog

Every React component, its file path, server or client boundary, props, and triggered actions. Primitives under `src/core/ui` export through `src/core/ui/index.ts`, while feature components live in `src/features/<slice>/presentation/`. Page-level placement lives in [Pages](pages.md), and styling rules live in [Design system](design.md).

## Shared UI primitives (`src/core/ui`)

- **`AppShell`** (`app-shell.tsx`, `app-shell/bars.tsx`, `app-shell/nav.tsx`, `"use client"`): renders the mobile bar, left sidebar without numeric nav badges, unobstructed topbar with route subtitle, `PageTopbarTriggers`, and optional `primaryAction`, `workspace-stage`, and right slide-in `InspectorDrawer`.
- **`InspectorProvider`** (`inspector.tsx`, `"use client"`): manages right contextual drawer state (`active`, `openInspector`, `toggleInspector`, `closeInspector`), `PageTopbarTriggers` (`items`, `primaryAction`, `subtitle`), Escape-key dismissal, and backdrop close below `1200px`.
- **`AccountMenu` & `SettingsInspectorContent`** (`account-menu.tsx`, `account-menu/use-switch.ts`, `"use client"`): renders the compact sidebar footer card (`Avatar`, name, role, and `44px` Settings gear button) opening the Settings inspector with appearance controls, `/onboarding` link, demo account switcher, and sign-out action.
- **`AppearanceSettings` & `useAppearance`** (`appearance/controls.tsx`, `appearance/state.ts`, `"use client"`): manages `thesara.appearance.v2` (`themeMode`, `textSize` `100|115|130`, `zoom` `100|110|120`), boot script injection, and cross-tab sync.
- **`Avatar`** (`avatar.tsx`, `"use client"`): renders DiceBear 9.x Thumbs squircle portraits seeded by display name via `next/image` (`unoptimized`) with automatic initials fallback on `onError`.
- **`Button`** (`button.tsx`): forwarded-ref button supporting `primary`, `tonal`, `secondary`, `outline`, `ghost`, and `danger` variants plus `sm`, `md`, and `lg` sizes.
- **`StatusBadge` / `Badge`** (`status-badge.tsx`): borderless semantic status badge mapping workflow keys onto `info`, `success`, `danger`, `warning`, and `neutral` tones.
- **`BrailleBar`, `CapacityBar`, `PlacesMeter`** (`progress.tsx`): `16px` square-dot progress bar and advisor quota indicators.
- **`Icon`, `IconSprite`, `FileIcon`, `BrandMark`** (`icon.tsx`): MingCute SVG sprite, `#i-thesara-mark` crest, and typed PDF/ZIP/document icons.
- **`Dialog` & `DialogActions`** (`dialog.tsx`, `dialog/use-element.ts`, `"use client"`): native `<dialog>` modal wrapper.
- **`Table` primitives** (`table.tsx`): `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`.
- **`Person`, `Metric`, `EmptyState`, `DateChip`, `Panel`, `ToastProvider`, `RouteLoading`, `RouteError`** (`person.tsx`, `metric.tsx`, `empty-state.tsx`, `date-chip.tsx`, `panel.tsx`, `toast.tsx`, `route-boundaries.tsx`).

## Identity (`src/features/identity/presentation`)

- **`WorkspaceLayout`** (`workspace-layout.tsx`, server): resolves session, profile, primary role label, and `navigationForRoles(roles)` for `AppShell`.
- **`SignInForm`** (`sign-in-form.tsx`, `sign-in-form/{parts,use-sign-in-form}.tsx`, `"use client"`): renders Thesara brand lockup and a single centered editorial sign-in card with optional Google Workspace OAuth, credentials form, and compact 2x2 demo role quick-fill buttons.
- **`ProfileForm`** (`profile-form.tsx`, `profile-form/{coordinator-form,student-form,notices,rail,use-profile-form}.tsx`, `"use client"`): full-width profile editor, email verification notices, display preferences card, and topbar `Account summary` inspector trigger.
- **`CoordinatorDirectory`** (`coordinator-directory.tsx`, `coordinator-directory/{header,model,proposals,results,subscription,use-coordinator-directory}.tsx`, `"use client"`): advisor table, search/open filters, topbar `Back to My Thesis` action, `ProposalForm` dialogs, and Socket.IO `capacity.changed` listener.
- **`AccountsManager`** (`accounts-manager.tsx`, `accounts-manager/{edit-dialog,model,table,toolbar,use-accounts-manager}.tsx`, `"use client"`): card-wrapped metrics, single-row `.toolbar` filters, aligned account table, and `adminUpdateAccountAction` dialog.

## Proposals (`src/features/proposals/presentation`)

- **`ProposalForm`** (`proposal-form.tsx`, `proposal-form/{parts,use-proposal-form}.tsx`, `"use client"`): create and revise topic forms (`submitProposalAction`, `reviseProposalAction`).
- **`ProposalList`** (`proposal-list.tsx`): renders proposal history records with `StatusBadge` and decision notes.
- **`DecisionPanel`** (`decision-panel.tsx`, `decision-panel/{meta,parts,use-decision-panel}.tsx`, `"use client"`): `Approve`, `Ask for edits`, and `Reject` controls calling `decideProposalAction`.

## Supervision (`src/features/supervision/presentation`)

- **`AdvisorTopbarTriggers` & `AlertsInspectorBody`** (`student/topbar-triggers.tsx`, `"use client"`): mounts `Alerts (N)` and `Deadlines` topbar right-inspector buttons on `/overview` and `/students`.
- **`StudentThesisView`** (`student/thesis-view.tsx`, `student/thesis-view/{inspectors,use-inspectors}.tsx`, `"use client"`): Student `My Thesis` view with `Welcome back, <first>` subtitle, `Alerts (N)` and `Advisor` topbar triggers, `Topic details` inspector, `BrailleBar`, and interactive `MilestoneList`.
- **`StudentTable`** (`student/table.tsx`, `student/table/{filter,inspector,use-table,views}.tsx`, `"use client"`): Advisor `My Students` view switching between `Requests & Students` (aligned table opening `StudentDetailInspector`) and `Chapter Feedback & Deadlines` (`StudentFeedbackPanel`).
- **`StudentDetailInspector`**, **`StudentFeedbackPanel`**, **`MilestoneList`** (`milestone-list.tsx`, `milestone-list/use-actions.ts`), and **`DeadlineForm`** (`deadline-form.tsx`, `deadline-form/use-deadline-form.ts`).

## Submissions & Review

- **`UploadForm`** (`upload-form.tsx`, `upload-form/use-upload-form.ts`), **`SupervisionUploadControls`** (`supervision-upload-controls.tsx`), **`VersionList`** (`version-list.tsx`), and **`LockControl`** (`lock-control.tsx`, `lock-control/use-lock-control.ts`).
- **`ChapterAnnotator`** (`chapter-annotator.tsx`, `chapter-annotator/{parts,use-chapter-annotator}.tsx`), **`SimilarityReport`** (`similarity-report.tsx`, `similarity-report/{parts,use-similarity-report}.tsx`), and **`SupervisorReportForm`** (`supervisor-report-form.tsx`, `supervisor-report-form/use-supervisor-report-form.ts`).

## Messaging (`src/features/messaging/presentation`)

- **`MessagesWorkspace`** (`messages-workspace.tsx`, server): loads inbox and messages, applying `.chat--single` for single threads and a locked prompt before topic approval.
- **`ConversationList`** (`conversation-list.tsx`, `"use client"`): renders minimal `Avatar` + participant name thread links matching `.prototype/src/pages/chat.js`.
- **`ChatPanel`** (`chat-panel.tsx`, `chat-panel/{use-composer,use-feed,views}.tsx`, `"use client"`): mounts topbar `Alerts`, `<Person>` header with `Thesis and files` right-inspector trigger, Socket.IO `conversation:<id>` feed, and `AttachmentPicker` composer.

## Defense, Grading, and Reports

- **`DefenseTabs`** (`defense-tabs.tsx`, `defense-tabs/schedule.tsx`, `"use client"`): switches `/coordinator/schedule` between `Schedule` (`Committees` inspector) and `Grading` (`Candidate details` inspector).
- **`ScheduleBoard`** (`schedule-board.tsx`, `schedule-board/*`), **`SlotEditor`** (`slot-editor.tsx`, `slot-editor/*`), and **`DossierChecklist`** (`dossier-checklist.tsx`, `dossier-checklist/*`).
- **`GradeEntry`** (`grade-entry.tsx`, `grade-entry/*`), **`LiveAverage`** (`live-average.tsx`), and **`SessionControls`** (`session-controls.tsx`, `session-controls/*`).
- **`ReportsViewer`** (`src/features/reports/reports-viewer.tsx`, `reports-viewer/{data,parts,use-filters}.tsx`, `"use client"`): single-row `.toolbar` filters, aligned audit table, and pagination.
- Route-local admin controls: `src/app/(admin)/committees/committee-controls.tsx` (`committee-controls/`) and `src/app/(admin)/admin/schedule/schedule-controls.tsx`.

See [Pages](pages.md), [Design system](design.md), and [Validation](validation.md).
