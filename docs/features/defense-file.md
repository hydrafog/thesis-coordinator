# Defense file

Checklist-backed dossier; verification; return for correction. Pages `/defense` (student), `/dossiers` (staff). Feature `src/features/defense`.

## Dossier lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED : submit
    RETURNED --> SUBMITTED : corrected + resubmit
    SUBMITTED --> VERIFIED : staff verifies (4 mandatory COMPLETE)
    SUBMITTED --> RETURNED : staff returns + feedback
    VERIFIED --> [*]
```

`DossierState` `DRAFT|SUBMITTED|VERIFIED|RETURNED`. `transitionDossierState` `SUBMIT|VERIFY|RETURN`. `DefenseFile.verifiedAt`,`feedback`. One `DefenseFile` per thesis; items `@@unique([defenseFileId,type])`.

## Checklist

`DossierItemType`, `MANDATORY_DOSSIER_TYPES`. `ItemStatus` `PENDING|COMPLETE`. `canVerifyDossier` requires all four `COMPLETE`.

| Item | Type | Required | Notes |
|---|---|---|---|
| Locked final thesis | `FINAL_THESIS` | yes | `fileKey` |
| Coordinator report | `COORDINATOR_REPORT` | yes | `fileKey?`; set separately (not auto-linked to `SupervisorReport`) |
| Similarity report | `SIMILARITY_REPORT` | yes | `fileKey?` |
| Assignment & approval record | `APPROVAL_RECORD` | yes | generated assignment PDF `fileKey` |
| Institutional documents | `INSTITUTIONAL_DOC` | optional | |

On approval a `DefenseFile` + `APPROVAL_RECORD` is seeded `COMPLETE`. `dossierRepository.createOrGet` seeds `DRAFT` + 4 `PENDING`. `updateDossierItemStatusAction`. `/defense` student read-only + readiness; `/dossiers` admin verify/return + item toggle. `submitDossierAction` exported, **not wired**. `dossierRepository.findAll(VERIFIED)`. A verified dossier is required for scheduling.

## Actions (`src/features/defense/actions.ts`, **no in-action auth**)

`submitDossierAction`, `verifyDossierAction`, `returnDossierAction`, `updateDossierItemStatusAction`. `revalidatePath`. Return `feedback` required. No audit event for dossier transitions. No realtime. See [Defense scheduling](defense-scheduling.md) + [Security gaps](../security-compliance/security.md).

## Components

`DossierChecklist` `isAdmin`. `Person`,`StatusBadge`,`Button`,`Dialog`,`EmptyState`. `DossierView`. `dossierBadge`. `Panel`.
