# Authentication and profile

Auth.js v5; university-domain Google + optional demonstration credentials. Registration sends confirmation email before `emailVerified`; account starts `ACTIVE`. Role-aware profile onboarding; 5–7 supervision quota; capacity events.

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
    E -->|yes| H[Dashboard by role]
    F --> H
```

- **Google**: `ALLOWED_AUTH_DOMAINS`; create `STUDENT` or `ADMINISTRATOR` by `inferInitialRoleFromEmail`; confirmation token 24h `/api/auth/verify`.
- **Demo credentials**: `demo123`, `DEMO_AUTH_ENABLED`, seeded accounts.
- **Onboarding** `/onboarding`: `ProfileForm`. **Student**: display name + `studyGroup`. **Coordinator**: name + `researchAreas` + `quota` 5–7; `assertQuotaCoversAccepted`. Actions `saveStudentProfileAction`, `saveCoordinatorProfileAction`. `resendConfirmationEmailAction`. `verified` param.
- **Profile saving** updates `User.name`, profile; `CAPACITY_CHANGED` on coordinator. `saveCoordinatorProfileAction` requires COORDINATOR/ADMIN; student requires STUDENT/ADMIN.
- **Appearance** (`AppearanceSettings`): light/dark, accent, zoom, persisted locally.
- **Sign out** `signOutAction` → `/sign-in`.

## Accounts administration (staff)

`/accounts` `AccountsManager`; `listAllAccounts`; `adminUpdateAccountAction` (`adminUpdateAccountSchema`, `status`, `roles` min 1); audit `account.updated`. Roles multi. See [Pages](../development/pages.md).

## Components

`SignInForm`, `ProfileForm`, `AccountsManager`, `WorkspaceLayout`/`AppShell`. `WorkspaceLayout` nav per role. `AccountMenu`.

## Rules

Server-side `requireUser`/`requireRole`; session re-loads roles; inactive → unauthenticated; university-domain check Google only; never trust client roles. `MIN/MAX_COORDINATOR_QUOTA=5/7`. Profiles expose only needed fields; `hashedPassword` not returned.

**Known gap**: `defense`/`grading` actions lack in-action auth. See [Security](../security-compliance/security.md).
