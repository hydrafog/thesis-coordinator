# Authentication and profile

Auth.js v5 provides university-domain Google Workspace sign-in and an optional local demonstration credentials provider. First Google sign-in creates an `ACTIVE` user and sends a confirmation email before setting `emailVerified`. Role-aware profile editing manages student study groups and advisor 5–7 supervision quotas with live `capacity.changed` events.

## Onboarding flow

```mermaid
flowchart TD
    A[Google sign-in or demo credentials] --> B{Domain allowed?}
    B -->|no| X[Reject]
    B -->|yes| C{Existing account?}
    C -->|no| D[Create ACTIVE user + initial role + confirmation email]
    C -->|yes| E{Active?}
    D --> F[/onboarding profile]
    E -->|no| G[Resend confirmation]
    E -->|yes| H[Role home route]
    F --> H
```

- **Sign in** (`/sign-in`): `SignInForm` presents the Thesara crest and wordmark, Google Workspace OAuth (`ALLOWED_AUTH_DOMAINS`, initial role via `inferInitialRoleFromEmail`, 24h `/api/auth/verify` confirmation token), and optional demo quick-fill accounts (`DEMO_AUTH_ENABLED`, password `demo123`).
- **Settings inspector** (every workspace page): clicking the `44px` gear button in the sidebar footer (`AccountMenu`) opens `SettingsInspectorContent` in the right contextual inspector with light/dark theme, text size (`100%`/`115%`/`130%`), page zoom (`100%`/`110%`/`120%`), a link to `/onboarding`, optional demo account switching, and sign out (`signOutAction` -> `/sign-in`).
- **Profile & verification** (`/onboarding`): `ProfileForm` edits display name, student `studyGroup` (`saveStudentProfileAction`), advisor `researchAreas` and 5–7 `quota` (`saveCoordinatorProfileAction`, guarded by `assertQuotaCoversAccepted`), email verification state (`resendConfirmationEmailAction`, `verified` query param), and full `AppearanceSettings`.
- **Profile saving** updates `User.name` and the role profile, emitting `capacity.changed` when an advisor updates quota or research areas.

## Accounts administration (staff)

`/accounts` (`AccountsManager`) calls `listAllAccounts` and `adminUpdateAccountAction` (`adminUpdateAccountSchema`, account status and multi-role assignment, writing `account.updated` audit events). See [Pages](../development/pages.md).

## Components

`SignInForm`, `ProfileForm`, `AccountsManager`, `WorkspaceLayout`, `AppShell`, `AccountMenu`, `SettingsInspectorContent`, `AppearanceSettings`, `Avatar`.

## Rules

Server-side `requireUser` and `requireRole` re-load roles per session; inactive accounts are treated as unauthenticated; university-domain restriction applies to Google OAuth; client roles are never trusted. `MIN_COORDINATOR_QUOTA=5`, `MAX_COORDINATOR_QUOTA=7`. `hashedPassword` is never returned in profile or account queries.

**Known gap**: `defense` and `grading` server actions do not re-check authorization inside the handler. See [Security](../security-compliance/security.md).
