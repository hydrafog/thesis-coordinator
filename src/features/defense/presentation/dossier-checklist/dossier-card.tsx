"use client";

import { Button } from "@/core/ui/button";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import {
  canVerifyDossier,
  DossierState,
  ItemStatus,
} from "../../domain/defense-file";
import { DOSSIER_BADGES } from "./constants";
import { renderStudentPendingHint } from "./pending-hint";
import type { DossierItemView, DossierView } from "./types";
import type { DossierChecklistState } from "./use-dossier-checklist";

interface DossierPartProps {
  dossier: DossierView;
  checklist: DossierChecklistState;
}

function DossierHead({
  dossier,
  isAdmin,
}: {
  dossier: DossierView;
  isAdmin: boolean;
}) {
  const badge = DOSSIER_BADGES[dossier.state];
  const completeCount = dossier.items.filter(
    (item) => item.status === ItemStatus.COMPLETE,
  ).length;
  return (
    <div className="section__head">
      {isAdmin ? (
        <Person name={dossier.studentName} sub={dossier.thesisTitle} />
      ) : (
        <span className="person__name">{dossier.thesisTitle}</span>
      )}
      {isAdmin ? (
        <StatusBadge status={badge.status} label={badge.label} />
      ) : (
        <span className="section__count">
          {completeCount} of {dossier.items.length} complete
        </span>
      )}
    </div>
  );
}

function ItemToggleButton({
  dossier,
  item,
  checklist,
}: DossierPartProps & { item: DossierItemView }) {
  const isComplete = item.status === ItemStatus.COMPLETE;
  const isUpdating = checklist.busyItemId === item.id;
  return (
    <Button
      size="sm"
      disabled={isUpdating || checklist.loading}
      onClick={() =>
        checklist.handleToggleItem(dossier.id, item.id, item.type, item.status)
      }
    >
      {isUpdating
        ? "Updating..."
        : isComplete
          ? "Mark pending"
          : "Mark complete"}
    </Button>
  );
}

function DossierItemRow({
  dossier,
  item,
  checklist,
  isAdmin,
}: DossierPartProps & { item: DossierItemView; isAdmin: boolean }) {
  const isComplete = item.status === ItemStatus.COMPLETE;
  return (
    <div className="record file-list__row">
      <div className="record__main">
        <span>{item.name}</span>
        {!isAdmin && !isComplete && renderStudentPendingHint(item.type)}
      </div>
      <div className="cluster">
        {item.downloadUrl && (
          <a
            href={item.downloadUrl}
            className="btn btn--sm btn--outline"
            target="_blank"
            rel="noreferrer"
          >
            Download
          </a>
        )}
        <StatusBadge
          status={isComplete ? "complete" : "pending"}
          label={isComplete ? "Complete" : "Pending"}
        />
        {isAdmin && dossier.state !== DossierState.VERIFIED && (
          <ItemToggleButton
            dossier={dossier}
            item={item}
            checklist={checklist}
          />
        )}
      </div>
    </div>
  );
}

function StudentSubmitBar({ dossier, checklist }: DossierPartProps) {
  const readiness = canVerifyDossier(dossier.items);
  const missingCount = readiness.missingItems.length;
  return (
    <div className="stack">
      <div className="cluster">
        <Button
          variant="primary"
          disabled={!readiness.canVerify || checklist.loading}
          onClick={() =>
            checklist.handleSubmitDossier(
              dossier.thesisId,
              dossier.state === DossierState.RETURNED,
            )
          }
        >
          {checklist.loading
            ? "Submitting..."
            : dossier.state === DossierState.RETURNED
              ? "Resubmit After Corrections"
              : "Submit Dossier for Verification"}
        </Button>
        {!readiness.canVerify && (
          <span className="person__sub">
            {missingCount} mandatory{" "}
            {missingCount === 1 ? "item remains" : "items remain"} before
            submission.
          </span>
        )}
      </div>
    </div>
  );
}

function AdminActions({ dossier, checklist }: DossierPartProps) {
  const { loading, busyItemId } = checklist;
  return (
    <div className="cluster">
      {dossier.state === DossierState.SUBMITTED && (
        <>
          <Button
            variant="primary"
            size="sm"
            disabled={loading || busyItemId !== null}
            onClick={() => checklist.handleVerify(dossier.id)}
          >
            {loading ? "Verifying..." : "Verify dossier"}
          </Button>
          <Button
            size="sm"
            data-decision="rejected"
            disabled={loading || busyItemId !== null}
            onClick={() => checklist.handleOpenReturn(dossier.id)}
          >
            Return for correction
          </Button>
        </>
      )}
      {dossier.lockedSubmissionId && (
        <Button
          size="sm"
          variant="outline"
          disabled={loading || busyItemId !== null}
          onClick={() =>
            checklist.handleOpenUnlock(dossier.lockedSubmissionId ?? "")
          }
        >
          Unlock / Supersede Final Submission
        </Button>
      )}
    </div>
  );
}

export function DossierCard({
  dossier,
  checklist,
  isAdmin,
}: DossierPartProps & { isAdmin: boolean }) {
  const canStudentSubmit =
    !isAdmin &&
    (dossier.state === DossierState.DRAFT ||
      dossier.state === DossierState.RETURNED);

  return (
    <article className="section">
      <DossierHead dossier={dossier} isAdmin={isAdmin} />

      {isAdmin && dossier.feedback && (
        <div className="feedback feedback--warning">
          <strong>Return feedback:</strong> {dossier.feedback}
        </div>
      )}

      <div className="file-list">
        {dossier.items.map((item) => (
          <DossierItemRow
            key={item.id}
            dossier={dossier}
            item={item}
            checklist={checklist}
            isAdmin={isAdmin}
          />
        ))}
      </div>

      {canStudentSubmit && (
        <StudentSubmitBar dossier={dossier} checklist={checklist} />
      )}

      {isAdmin && <AdminActions dossier={dossier} checklist={checklist} />}
    </article>
  );
}
