# Security and compliance

Authorization is server-side; clients never dictate role. University-domain Google auth (+ optional demo credentials), role and ownership guards, private single-bucket storage, short-lived HMAC download grants, upload validation, audit events, secret hygiene, and data minimization. This page maps what **is** implemented in this checkout and lists known gaps; it is not a claim of external audit.

## Control map

```mermaid
flowchart TD
    A[University-domain auth / JWT] --> B[Middleware role gate]
    B --> C[Server-side authorization]
    C --> D[Private MinIO storage]
    D --> E[5-min HMAC download grant + ownership]
    E --> F[Upload validation + signature]
    F --> G[Audit events]
    G --> H[Logging hygiene + secret handling]
```

See [Security](security.md) and [Privacy](privacy.md). Specifics in [Auth](../architecture/high-level.md), [File storage](../architecture/file-storage.md), [Real-time](../architecture/realtime.md), [Security-compliance notes in code](security.md).
