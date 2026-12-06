# Quickstart

1. Run `nix develop`, or install Node 22 + pnpm + Docker.
2. Run `pnpm install`.
3. Run `docker compose up -d`.

Docker Compose starts PostgreSQL 16, MinIO, Mailpit, the `db-init` one-shot (`prisma db push` + seed), the Thesara `web` app on `http://localhost:3000`, and the Socket.IO `events` server on `:3001`. Mailpit inbox runs at `http://localhost:8025` and the MinIO console at `:9001`.

## Demo walkthrough

Open `http://localhost:3000` and sign in with any seeded account (password `demo123`):

- **Student with active thesis** (`liam@student.univ.edu`): lands on `/supervision` (`My Thesis`) with milestones (`BrailleBar`), draft upload, and topbar inspector drawers (`Advisor`, `Uploaded files`, `Topic details`); visit `/messages` and `/defense` (`Defense & Grade`).
- **Student exploring advisors** (`student@student.univ.edu`): browse `/proposals` (`Find an Advisor`) and submit a topic proposal.
- **Advisor** (`coordinator@univ.edu`): lands on `/overview` (`Home`), manages requests and chapter feedback on `/students` (`Requests & Students` and `Chapter Feedback & Deadlines`), messages students on `/coordinator/messages`, and opens defense schedules on `/coordinator/schedule`.
- **Committee chair** (`president@univ.edu`): lands directly on `/coordinator/schedule?tab=grading` (`Defense` -> `Grading`) to enter 1–10 scores and close grading.
- **Administrator** (`admin@univ.edu`): lands on `/accounts` and manages `/committees`, `/admin/schedule`, `/dossiers`, and `/reports`.

Use the gear icon in the sidebar footer on any page to open the right-side **Settings** inspector (light/dark mode, text size, page zoom, profile link, quick demo switcher, and sign out).

**Without Compose:** run `docker compose up -d postgres minio mailpit`, then `pnpm db:generate && pnpm db:push && pnpm db:seed`, `pnpm dev`, and `pnpm events:build && pnpm events:start`.

Use synthetic accounts only; never connect production data locally. See [Installation](installation.md) and [Docker Compose](../deployment/docker-compose.md).
