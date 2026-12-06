# CI/CD

`.github/workflows/quality.yml` runs on push and pull request for Thesara. `.github/dependabot.yml` manages dependency updates. Lefthook (`lefthook.yml`) mirrors checks locally.

## Pipeline

Repository validation -> secret scanning -> source-policy, boundary, size-cap, and doc-link checks -> format check -> lint -> typecheck -> tests -> build -> Nix check. Package scripts (`format:check`, `lint`, `typecheck`, `test`, `build`, `events:build`, `db:generate`) define JavaScript verification; `scripts/validation/` (`validate_repository.py`, `validate_secrets.py`, `validate_source_policy.py`, `validate_boundary.py`, `validate_size_cap.py`, `validate_doc_links.py`, `validate_commit_message.py`) enforces repository invariants alongside `nix flake check`.

```mermaid
flowchart LR
    P[Push / PR] --> V[Validate repo]
    V --> S[Secret scan]
    S --> SP[Policy, boundary & links]
    SP --> L[Lint + format]
    L --> T[Typecheck + tests]
    T --> B[Next + events build]
    B --> N[Nix validation]
```

Deployment and migration release jobs are not included in the committed workflow; schema deployment relies on `prisma db push` until a committed `prisma/migrations/` history is introduced.
