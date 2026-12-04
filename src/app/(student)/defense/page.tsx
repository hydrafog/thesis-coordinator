import React from "react";
import { redirect } from "next/navigation";
import {
  DossierItemType,
  DossierState,
  ItemStatus,
  MilestoneState,
  SubmissionState,
} from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { prisma } from "@/core/db/prisma";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { Panel } from "@/core/ui/panel";
import { StatusBadge, type StatusKey } from "@/core/ui/status-badge";
import {
  DossierChecklist,
  type DossierView,
} from "@/features/defense/presentation/dossier-checklist";
import {
  ScheduleBoard,
  type ScheduleSlotView,
} from "@/features/defense/presentation/schedule-board";
import { proposalStateToBadge } from "@/features/proposals/domain/proposal-state";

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
          proposals: {
            orderBy: { updatedAt: "desc" },
            take: 1,
          },
          milestones: true,
          submissions: {
            where: { state: SubmissionState.LOCKED },
            take: 1,
          },
          defenseSlot: {
            include: {
              committee: true,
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

  const activeThesis = studentProfile?.theses[0];
  const slot = activeThesis?.defenseSlot ?? null;
  const dossier = activeThesis?.defenseFile ?? null;
  const latestProposal = activeThesis?.proposals[0] ?? null;
  const milestones = activeThesis?.milestones ?? [];
  const completedMilestones = milestones.filter(
    (m) => m.state === MilestoneState.COMPLETED,
  ).length;
  const hasFinalThesis =
    Boolean(activeThesis?.submissions.length) ||
    Boolean(
      dossier?.items.some(
        (item) =>
          item.type === DossierItemType.FINAL_THESIS &&
          item.status === ItemStatus.COMPLETE,
      ),
    );
  const currentDossierBadge = dossierBadge(dossier?.state);

  const slotViews: ScheduleSlotView[] = slot
    ? [
        {
          id: slot.id,
          date: slot.date.toISOString(),
          startTime: slot.startTime,
          endTime: slot.endTime,
          durationMinutes: slot.durationMinutes,
          room: slot.room,
          status: slot.status,
          order: slot.order,
          studentName: studentProfile?.user.name ?? "Student",
          thesisTitle: activeThesis?.title,
          committeeName: slot.committee?.name,
        },
      ]
    : [];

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
    <div className="workspace">
      <main className="workspace__main" id="main">
        {dossier?.state === DossierState.RETURNED && (
          <div role="alert" className="feedback feedback--warning">
            <strong>Action required — dossier returned by staff:</strong>{" "}
            {dossier.feedback ||
              "Please address the missing or incomplete items below and resubmit your dossier."}
          </div>
        )}

        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Defense summary</h2>
            <span className="section__count">
              {slotViews.length}{" "}
              {slotViews.length === 1 ? "session" : "sessions"}
            </span>
          </div>
          {slotViews.length > 0 ? (
            <ScheduleBoard slots={slotViews} isAdmin={false} />
          ) : (
            <p className="muted-block">
              Your 20-minute defense slot will appear here once staff verify
              your dossier.
            </p>
          )}
        </section>

        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Defense dossier</h2>
            {dossier && (
              <StatusBadge
                status={currentDossierBadge.status}
                label={currentDossierBadge.label}
              />
            )}
          </div>
          <DossierChecklist dossiers={dossierViews} isAdmin={false} />
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="schedule-readiness" title="Defense readiness">
          <div className="kv">
            <div className="kv__row">
              <span className="kv__key">Topic</span>
              <span>
                <StatusBadge
                  status={
                    latestProposal
                      ? proposalStateToBadge(latestProposal.state)
                      : "draft"
                  }
                />
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Milestones</span>
              <span className="kv__value">
                {milestones.length > 0
                  ? `${completedMilestones} of ${milestones.length} done`
                  : "None assigned"}
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Final thesis file</span>
              <span>
                <StatusBadge status={hasFinalThesis ? "complete" : "pending"} />
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Dossier</span>
              <span>
                <StatusBadge
                  status={currentDossierBadge.status}
                  label={currentDossierBadge.label}
                />
              </span>
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
