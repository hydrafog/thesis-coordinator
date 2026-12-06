# Backups

No automated backup job is committed in this repository. The recommended Thesara operations plan backs up PostgreSQL on a tested schedule and retains MinIO object-storage versions for thesis submissions, advisor reports, generated assignment PDFs, and audit-relevant files. Restrict backup access, encrypt backups, monitor failures, and run restoration drills verifying both relational records and binary object availability. A backup policy is complete once the institution records recovery objectives, retention periods, and an operational owner.

Persistent volumes in Docker Compose: `postgres_data` and `minio_data`. Because the database applies `prisma/schema.prisma` via `prisma db push` without committed migration history, full restoration requires a PostgreSQL dump, MinIO bucket data, and matching `AUTH_SECRET`.

## Schedule

| Target | Frequency | Retention | Verification |
|---|---|---|---|
| PostgreSQL | Nightly | 30 days + monthly archive | Weekly restore drill |
| MinIO versions | Continuous | Per institutional policy | Monthly object availability check |
| Audit exports | Weekly | 1 year | Quarterly review |

## Restoration drill

```mermaid
flowchart LR
    A[Backup] --> B[Restore to isolated environment]
    B --> C[Verify relational integrity]
    C --> D[Verify object availability]
    D --> E[Record result + owner sign-off]
```
