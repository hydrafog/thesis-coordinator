# Backups

No backup mechanism is committed in this repository. The recommended operations plan backs up PostgreSQL on a tested schedule and retains object-storage versions for important submissions, generated PDFs, and audit-relevant files. Restrict backup access, encrypt backups, monitor failures, and perform restoration drills that verify both relational records and object availability. A backup policy is not complete until recovery objectives, retention periods, and an owner are recorded by the institution.

Current persistent volumes in Compose: `postgres_data`, `minio_data`. Application DB has no committed migration history (`prisma db push`); restoring requires a full PostgreSQL dump + MinIO data + matching `AUTH_SECRET`.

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
