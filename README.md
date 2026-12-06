<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-hero-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/logo-hero-light.svg">
    <img src="assets/brand/logo-hero-light.svg" width="520" alt="Thesara — Thesis Coordinator">
  </picture>

  <p><strong>Bachelor thesis supervision and defense management</strong></p>

  <p>
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-3569A8?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js"></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6-3569A8?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"></a>
    <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-16-3569A8?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL"></a>
    <a href="https://pnpm.io/"><img src="https://img.shields.io/badge/pnpm-10.34.7-3569A8?style=flat-square&logo=pnpm&logoColor=white" alt="pnpm"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0--only-3569A8?style=flat-square" alt="License: AGPL-3.0-only"></a>
  </p>
</div>

Thesara consolidates topic proposals, milestone tracking, draft reviews, similarity checks, defense scheduling, and committee grading into one role-aware workflow for students, advisors, committees, and faculty administrators, replacing scattered email threads and manual spreadsheets.

<h3 id="documentation">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banners/heading-documentation-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/banners/heading-documentation-light.svg">
    <img src="assets/banners/heading-documentation-light.svg" alt="Documentation" width="100%">
  </picture>
</h3>

<details>
<summary><strong>Getting Started</strong></summary>

| Document | Description |
|----------|-------------|
| [Installation](docs/getting-started/installation.md) | Setup Docker, PostgreSQL, MinIO, local fonts, and environment variables |
| [Configuration](docs/getting-started/configuration.md) | Google OAuth, SMTP, and storage credentials |
| [Quickstart](docs/getting-started/quickstart.md) | Run the full stack locally with Docker Compose |

</details>

<details>
<summary><strong>Architecture</strong></summary>

| Document | Description |
|----------|-------------|
| [High-Level](docs/architecture/high-level.md) | Next.js, Socket.io, PostgreSQL, and MinIO components |
| [Data Model](docs/architecture/data-model.md) | Core entities and relationships |
| [Database Schema](docs/architecture/database-schema.md) | Prisma schema and table definitions |
| [Thesis Workflow](docs/architecture/thesis-workflow.md) | Topic approval, supervision, and defense stages |
| [Real-time Events](docs/architecture/realtime.md) | Socket.io events for capacity, messaging, and live grading |
| [File Storage](docs/architecture/file-storage.md) | Private MinIO buckets and signed authorization |
| [PDF Generation](docs/architecture/pdf-generation.md) | Assignment and defense minutes rendering |

</details>

<details>
<summary><strong>Features</strong></summary>

| Document | Description |
|----------|-------------|
| [Authentication & Profile](docs/features/authentication-profile.md) | Google sign-in, Settings inspector, study groups, and advisor quotas |
| [Topic Proposal](docs/features/topic-proposal.md) | Advisor directory filtering and proposal submission |
| [Approval & Deadlines](docs/features/approval-deadlines.md) | Approve, ask for edits, reject, and track student deadlines |
| [Private Messaging](docs/features/private-messaging.md) | Advisor-student chat with PDF and ZIP attachments |
| [Files & Submissions](docs/features/files-submissions.md) | Milestone tree and versioned PDF and ZIP uploads |
| [Review & Similarity](docs/features/review-similarity.md) | Chapter feedback, text similarity, final lock, and advisor report |
| [Defense Scheduling](docs/features/defense-scheduling.md) | 20-minute slot assignment and committee schedule |
| [Defense File](docs/features/defense-file.md) | Four-item defense dossier checklist and verification |
| [Live Gradebook](docs/features/live-gradebook.md) | Committee grading tab, final grade card, and official minutes PDF |

</details>

<details>
<summary><strong>Development</strong></summary>

| Document | Description |
|----------|-------------|
| [Coding Style](docs/development/coding-style.md) | TypeScript, Next.js, and Prisma conventions |
| [Design System](docs/development/design.md) | Thesara Stone/Night tokens, local fonts, right inspector, and primitives |
| [Components](docs/development/components.md) | Core UI primitives and feature presentation catalog |
| [Pages](docs/development/pages.md) | Consolidated route map across student, advisor, committee, and admin roles |
| [Testing](docs/development/testing.md) | Unit, integration, and end-to-end tests |
| [Project Structure](docs/development/project-structure.md) | Directory layout, organized assets, and module boundaries |
| [Team Responsibilities](docs/development/team-responsibilities.md) | Scope split across three developers |

</details>

<details>
<summary><strong>Deployment & Operations</strong></summary>

| Document | Description |
|----------|-------------|
| [Docker Compose](docs/deployment/docker-compose.md) | Container setup and Cloudflare Tunnel |
| [CI/CD](docs/deployment/ci-cd.md) | GitHub Actions pipeline |
| [Backups](docs/operations/backups.md) | PostgreSQL nightly automated backups |

</details>

<details>
<summary><strong>Security & Compliance</strong></summary>

| Document | Description |
|----------|-------------|
| [Security](docs/security-compliance/security.md) | Signed authorization and role guards |
| [Privacy](docs/security-compliance/privacy.md) | Data handling, local fonts, and user privacy |

</details>

<h3 id="screenshots">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banners/heading-screenshots-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/banners/heading-screenshots-light.svg">
    <img src="assets/banners/heading-screenshots-light.svg" alt="Screenshots" width="100%">
  </picture>
</h3>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/screens-grid-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/screens-grid-light.png">
    <img src="assets/screenshots/screens-grid-light.png" alt="Grid of Thesara screens across roles" width="100%">
  </picture>
</p>

<h3 id="license">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banners/heading-license-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/banners/heading-license-light.svg">
    <img src="assets/banners/heading-license-light.svg" alt="License" width="100%">
  </picture>
</h3>

All project source code, protocols, and scripts are licensed under the [AGPL-3.0-only](LICENSE).
