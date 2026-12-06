# Defense file

Checklist-backed defense dossier tracking the four items required before defense, staff verification, and return-for-correction feedback. Pages: `/defense` (`Defense & Grade` -> `Required before defense` section for students) and `/dossiers` (staff administration). Feature slice: `src/features/defense`.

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

`DossierState`: `DRAFT | SUBMITTED | VERIFIED | RETURNED`. Transitions run through `transitionDossierState` (`SUBMIT | VERIFY | RETURN`). One `DefenseFile` exists per thesis with unique items per `(defenseFileId, type)`.

## Checklist (`Required before defense`)

`MANDATORY_DOSSIER_TYPES` defines the four items required for `canVerifyDossier`:

| Display label | `DossierItemType` | Required | Notes |
|---|---|---|---|
| Locked final thesis | `FINAL_THESIS` | yes | `fileKey` |
| Advisor report | `COORDINATOR_REPORT` | yes | `fileKey?`; tracked independently from `SupervisorReport` |
| Similarity report | `SIMILARITY_REPORT` | yes | `fileKey?` |
| Assignment & approval record | `APPROVAL_RECORD` | yes | Generated assignment PDF `fileKey` |
| Institutional documents | `INSTITUTIONAL_DOC` | optional | Optional supporting record |

Proposal approval seeds a `DefenseFile` with `APPROVAL_RECORD` marked `COMPLETE`. Students view checklist readiness alongside their defense slot and final grade on `/defense`. Staff toggle item completion, verify complete dossiers, or return dossiers with required feedback on `/dossiers`. (`submitDossierAction` is exported in `src/features/defense/actions/dossier.ts` and not surfaced in UI.)

## Actions and components

Actions (`src/features/defense/actions/dossier.ts`, `"use server"`, no in-action auth): `submitDossierAction`, `verifyDossierAction`, `returnDossierAction`, `updateDossierItemStatusAction`. Mutations call `revalidatePath`.

Components: `DossierChecklist` (`isAdmin`), `Person`, `StatusBadge`, `Button`, `Dialog`, `EmptyState`. See [Defense scheduling](defense-scheduling.md) and [Security](../security-compliance/security.md).
