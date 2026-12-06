"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { DossierItemType } from "../../domain/defense-file";

export function renderStudentPendingHint(type: DossierItemType): ReactNode {
  switch (type) {
    case DossierItemType.FINAL_THESIS:
      return (
        <span className="person__sub">
          <Link href="/supervision">Lock your final draft on Supervision</Link>
        </span>
      );
    case DossierItemType.COORDINATOR_REPORT:
      return <span className="person__sub">Waiting for supervisor upload</span>;
    case DossierItemType.SIMILARITY_REPORT:
      return (
        <span className="person__sub">
          Waiting for supervisor similarity review
        </span>
      );
    case DossierItemType.APPROVAL_RECORD:
      return (
        <span className="person__sub">
          Generated automatically on topic approval
        </span>
      );
    default:
      return null;
  }
}
