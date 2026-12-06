# Security and compliance

Thesara enforces authorization server-side; clients never dictate role. Controls cover university-domain Google Workspace auth (plus optional local demo credentials), middleware and server-side role and ownership guards, single private MinIO storage, short-lived HMAC download grants, strict upload validation, structured audit events, secret hygiene, local font bundling, and data minimization. This section documents what is implemented in the checkout alongside explicit known gaps and does not represent an external audit claim.

## Control map

```mermaid
flowchart TD
    A[University-domain auth / JWT] --> B[Middleware role gate]
    B --> C[Server-side authorization]
    C --> D[Private MinIO storage]
    D --> E[5-min HMAC download grant + ownership]
    E --> F[Upload validation + binary signature]
    F --> G[Audit events]
    G --> H[Logging hygiene + secret handling]
```

See [Security](security.md) and [Privacy](privacy.md). Additional detail appears in [High-level architecture](../architecture/high-level.md), [File storage](../architecture/file-storage.md), and [Real-time events](../architecture/realtime.md).
