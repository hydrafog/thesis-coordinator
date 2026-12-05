# CI/CD

`.github/workflows/quality.yml` runs on push/PR. `.github/dependabot.yml` manages dependency updates. Lefthook mirrors checks locally.

## Pipeline

Repository validation → secret scanning → source-policy checks → format check → lint → typecheck → tests → build → Nix check. Package scripts (`format:check`, `lint`, `typecheck`, `test`, `build`, `events:build`, `db:generate`) define the JavaScript checks. Scripts in `scripts/validation/` (`validate_repository.py`, `validate_secrets.py`, `validate_source_policy.py`, `validate_commit_message.py`) and `nix flake check`.

```mermaid
flowchart LR
    P[Push / PR] --> V[Validate repo]
    V --> S[Secret scan]
    S --> SP[Source policy]
    SP --> L[Lint + format]
    L --> T[Typecheck + tests]
    T --> B[Build]
    B --> N[Nix validation]
```

Deployment/migration/release stages are not in the committed pipeline; there is no committed `prisma/migrations/`. Production schema uses `prisma db push` or `prisma migrate deploy` against an empty `prisma/migrations`. No `git push` from the app.
