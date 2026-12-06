import React from "react";
import { redirect } from "next/navigation";
import { DossierState, ItemStatus } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { prisma } from "@/core/db/prisma";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { Icon } from "@/core/ui/icon";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import {
  DossierChecklist,
  type DossierView,
} from "@/features/defense/presentation/dossier-checklist";

export const dynamic = "force-dynamic";

function dossierBadge(state?: DossierState): {
  status: StatusKey;
  label: string;
} {
  switch (state) {
    case DossierState.VERIFIED:
      return { status: "approved", label: "Verified" };
    case DossierState.SUBMITTED:
      return { status: "submitted", label: "Submitted" };
    case DossierState.RETURNED:
      return { status: "rejected", label: "Returned" };
    case DossierState.DRAFT:
      return { status: "draft", label: "Draft" };
    default:
      return { status: "pending", label: "Pending" };
  }
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatShort(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default async function StudentDefensePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    include: {
      user: true,
      theses: {
        orderBy: { createdAt: "desc" },
        include: {
          defenseSlot: {
            include: {
              committee: true,
              gradingSession: {
                include: {
                  grades: true,
                  minutes: true,
                },
              },
            },
          },
          defenseFile: {
            include: {
              items: true,
            },
          },
        },
      },
    },
  });

  const activeThesis = studentProfile?.theses[0] ?? null;
  const slot = activeThesis?.defenseSlot ?? null;
  const dossier = activeThesis?.defenseFile ?? null;
  const session = slot?.gradingSession ?? null;
  const isFinalized = session?.state === "CLOSED";
  const finalAverage =
    isFinalized && typeof session?.finalAverage === "number"
      ? session.finalAverage
      : null;
  const minutesPdfUrl =
    isFinalized && session?.minutes?.pdfKey
      ? createDownloadUrl(session.minutes.pdfKey, user.id)
      : null;
  const completedItems =
    dossier?.items.filter((i) => i.status === ItemStatus.COMPLETE).length ?? 0;
  const badge = dossierBadge(dossier?.state);

  const dossierViews: DossierView[] = dossier
    ? [
        {
          id: dossier.id,
          thesisId: dossier.thesisId,
          studentName: studentProfile?.user.name ?? "Student",
          thesisTitle: activeThesis?.title ?? "",
          state: dossier.state,
          feedback: dossier.feedback,
          items: dossier.items.map((item) => ({
            id: item.id,
            type: item.type,
            name: item.name,
            fileKey: item.fileKey,
            downloadUrl: item.fileKey
              ? createDownloadUrl(item.fileKey, user.id)
              : null,
            status: item.status,
          })),
        },
      ]
    : [];

  return (
    <main className="stack" id="main">
      {dossier?.state === DossierState.RETURNED ? (
        <div role="alert" className="banner banner--danger">
          <div>
            <strong>Dossier returned for corrections</strong>
            <p className="muted-block">
              {dossier.feedback ||
                "Review the missing items below and resubmit your defense dossier."}
            </p>
          </div>
        </div>
      ) : null}

      <article className="card">
        <div className="section__head">
          <h2 className="section__label">Required before defense</h2>
          <div className="cluster">
            <span className="section__count">{completedItems} of 4 done</span>
            {dossier ? (
              <StatusBadge status={badge.status} label={badge.label} />
            ) : null}
          </div>
        </div>
        <DossierChecklist dossiers={dossierViews} isAdmin={false} />
      </article>

      <article className="card">
        <div className="section__head">
          <h2 className="section__label">Defense time &amp; room</h2>
          {slot ? (
            <StatusBadge status="approved" label="Scheduled" />
          ) : (
            <span className="mono muted">Assigned after verification</span>
          )}
        </div>
        {slot ? (
          <div className="agenda__entry">
            <time
              className="agenda__time"
              dateTime={`${slot.date.toISOString().slice(0, 10)}T${slot.startTime}`}
            >
              {formatShort(slot.date)}, {slot.startTime}
            </time>
            <div className="agenda__info">
              <span className="person__name">
                {slot.committee?.name ?? "Defense committee"}, Room {slot.room}
              </span>
              <span className="person__sub">
                {formatDate(slot.date)}, {slot.durationMinutes} minutes
              </span>
            </div>
          </div>
        ) : (
          <p className="card__lead">
            Once all four required items are verified, your 20-minute defense
            slot, room, and committee appear here.
          </p>
        )}
      </article>

      <article className="card">
        <div className="section__head">
          <h2 className="section__label">Final grade</h2>
          <StatusBadge
            status={isFinalized ? "finalized" : "pending"}
            label={isFinalized ? "Finalized" : "Pending"}
          />
        </div>
        {isFinalized && finalAverage !== null ? (
          <div className="stack">
            <p className="grades__result">
              {finalAverage.toFixed(2)}{" "}
              <span className="metric__unit">out of 10</span>
            </p>
            <p className="muted-block">
              Final committee average across {session?.grades.length ?? 3}{" "}
              committee members.
            </p>
            {minutesPdfUrl ? (
              <div className="cluster">
                <a className="btn btn--primary btn--sm" href={minutesPdfUrl}>
                  <Icon name="download-2-line" small />
                  <span>Download official minutes (PDF)</span>
                </a>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="card__lead">
            Your final grade and official defense minutes appear here after the
            committee closes grading.
          </p>
        )}
      </article>
    </main>
  );
}
