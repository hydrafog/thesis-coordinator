import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getSessionUser, type SessionUser } from "@/core/auth/session";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { EmptyState } from "@/core/ui/empty-state";
import { StatusBadge } from "@/core/ui/status-badge";
import { slotRepository } from "@/features/defense/data/slot-repository";
import {
  DefenseTabs,
  type CommitteeSummary,
} from "@/features/defense/presentation/defense-tabs";
import type { ScheduleSlotView } from "@/features/defense/presentation/schedule-board";
import {
  canActorCloseSession,
  gradingRepository,
} from "@/features/grading/data/grading-repository";
import { computeLiveMean } from "@/features/grading/domain/grading-session";
import {
  GradeEntry,
  type CommitteeMemberGradeRow,
} from "@/features/grading/presentation/grade-entry";
import { LiveAverage } from "@/features/grading/presentation/live-average";
import { SessionControls } from "@/features/grading/presentation/session-controls";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{ tab?: string; slotId?: string; scope?: string }>;
}

type SlotRecord = Awaited<ReturnType<typeof slotRepository.findAll>>[number];

async function buildGradingView(
  user: SessionUser,
  allSlots: SlotRecord[],
  params: { slotId?: string; scope?: string },
): Promise<React.ReactNode> {
  const isStaff =
    user.roles.includes(UserRole.ADMINISTRATOR) ||
    user.roles.includes(UserRole.SECRETARY);
  const showAll = isStaff && params.scope === "all";
  const slots = showAll
    ? allSlots
    : allSlots.filter((slot) =>
        slot.committee?.members.some((m) => m.userId === user.id),
      );

  const activeSlot =
    (params.slotId ? slots.find((s) => s.id === params.slotId) : undefined) ??
    slots[0] ??
    null;

  if (slots.length === 0 || !activeSlot) {
    return (
      <section className="card">
        <EmptyState
          title="No candidates to grade"
          text={
            isStaff && !showAll
              ? "You are not assigned to a committee slot. Switch to All committees to inspect sessions."
              : "Students scheduled for your defense committee appear here."
          }
          action={
            isStaff && !showAll ? (
              <Link
                className="btn btn--tonal btn--sm"
                href="/coordinator/schedule?tab=grading&scope=all"
              >
                All committees
              </Link>
            ) : undefined
          }
        />
      </section>
    );
  }

  const session = await gradingRepository.createOrGetSession(activeSlot.id);
  const committeeMembers = activeSlot.committee?.members ?? [];
  const grades = session.grades;
  const memberRows: CommitteeMemberGradeRow[] = committeeMembers.map((m) => {
    const existing = grades.find((g) => g.memberId === m.userId);
    return {
      memberId: m.userId,
      name: m.user.name ?? m.user.email,
      role: m.role,
      currentGrade: existing ? existing.value : null,
      criterion: existing?.criterion,
      weight: existing?.weight,
    };
  });

  const { average, formatted } = computeLiveMean(
    grades.map((g) => ({ value: g.value, weight: g.weight })),
  );
  const isClosed = session.state === "CLOSED";
  const validCount = memberRows.filter((m) => m.currentGrade !== null).length;
  const isPresident = canActorCloseSession(user, committeeMembers).allowed;
  const canClose =
    !isClosed &&
    isPresident &&
    memberRows.length > 0 &&
    validCount === memberRows.length;
  const minutesUrl = session.minutes?.pdfKey
    ? createDownloadUrl(session.minutes.pdfKey, user.id)
    : null;

  return (
    <div className="stack">
      <section className="card">
        <div className="section__head">
          <div>
            <h2 className="section__label">Committee grading</h2>
            <p className="muted-block">
              {activeSlot.thesis?.student.user.name ?? "Candidate"} —{" "}
              {activeSlot.thesis?.title ?? "Thesis defense"}
            </p>
          </div>
          <div className="cluster">
            {isStaff ? (
              <Link
                className="btn btn--sm"
                href={
                  showAll
                    ? "/coordinator/schedule?tab=grading"
                    : "/coordinator/schedule?tab=grading&scope=all"
                }
              >
                {showAll ? "My committees" : "All committees"}
              </Link>
            ) : null}
            <StatusBadge
              status={isClosed ? "finalized" : "pending"}
              label={isClosed ? "Finalized" : "Live session"}
            />
          </div>
        </div>

        {slots.length > 1 ? (
          <nav className="tabs" aria-label="Select defense candidate">
            {slots.map((slot) => (
              <Link
                key={slot.id}
                className="tab"
                href={`/coordinator/schedule?tab=grading&slotId=${encodeURIComponent(slot.id)}${showAll ? "&scope=all" : ""}`}
                aria-pressed={slot.id === activeSlot.id}
              >
                {slot.thesis?.student.user.name ?? "Candidate"}
              </Link>
            ))}
          </nav>
        ) : null}

        <LiveAverage
          defenseSlotId={activeSlot.id}
          average={average}
          formatted={formatted}
          isClosed={isClosed}
          totalGradesEntered={validCount}
          expectedGradesCount={memberRows.length}
        />

        <GradeEntry
          key={session.id}
          gradingSessionId={session.id}
          members={memberRows}
          currentUserId={user.id}
          isClosed={isClosed}
        />

        <SessionControls
          key={`controls-${session.id}`}
          gradingSessionId={session.id}
          isClosed={isClosed}
          canClose={canClose}
          isPresident={isPresident}
          minutesDownloadUrl={minutesUrl}
        />
      </section>
    </div>
  );
}

export default async function CoordinatorSchedulePage({
  searchParams,
}: PageProps) {
  const [user, slots, params] = await Promise.all([
    getSessionUser(),
    slotRepository.findAll(),
    searchParams
      ? searchParams
      : Promise.resolve<{
          tab?: string;
          slotId?: string;
          scope?: string;
        }>({}),
  ]);

  if (!user) {
    redirect("/sign-in");
  }

  const activeTab = params.tab === "grading" ? "grading" : "schedule";
  const slotDtos: ScheduleSlotView[] = slots.map((s) => ({
    id: s.id,
    date: s.date.toISOString(),
    startTime: s.startTime,
    endTime: s.endTime,
    durationMinutes: s.durationMinutes,
    room: s.room,
    status: s.status,
    order: s.order,
    studentName: s.thesis?.student.user.name ?? "Unassigned",
    thesisTitle: s.thesis?.title,
    committeeName: s.committee?.name,
    supervisorUserId: s.thesis?.coordinator?.user?.id ?? null,
    committeeMemberUserIds: s.committee
      ? s.committee.members.map((m) => m.userId)
      : [],
  }));

  const committees: CommitteeSummary[] = Array.from(
    slots
      .reduce((acc, slot) => {
        const name = slot.committee?.name;
        if (!name) {
          return acc;
        }
        const existing = acc.get(name);
        if (existing) {
          existing.count += 1;
        } else {
          acc.set(name, { name, room: slot.room, count: 1 });
        }
        return acc;
      }, new Map<string, CommitteeSummary>())
      .values(),
  );

  const gradingContent =
    activeTab === "grading"
      ? await buildGradingView(user, slots, params)
      : null;

  return (
    <main id="main">
      <DefenseTabs
        activeTab={activeTab}
        slots={slotDtos}
        committees={committees}
        gradingContent={gradingContent}
      />
    </main>
  );
}
