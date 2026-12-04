import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getSessionUser } from "@/core/auth/session";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { EmptyState } from "@/core/ui/empty-state";
import { Panel } from "@/core/ui/panel";
import { StatusBadge } from "@/core/ui/status-badge";
import { slotRepository } from "@/features/defense/data/slot-repository";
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
  searchParams?: Promise<{ slotId?: string; scope?: string }>;
}

function formatSessionDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function GradebookPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const isStaff =
    user.roles.includes(UserRole.ADMINISTRATOR) ||
    user.roles.includes(UserRole.SECRETARY);
  const showAll = isStaff && resolvedParams.scope === "all";

  const allSlots = await slotRepository.findAll();
  const slots = showAll
    ? allSlots
    : allSlots.filter((slot) =>
        slot.committee?.members.some((m) => m.userId === user.id),
      );

  const sessionSummaries =
    await gradingRepository.findSessionSummariesBySlotIds(
      slots.map((s) => s.id),
    );
  const summaryBySlotId = new Map(
    sessionSummaries.map((item) => [item.defenseSlotId, item]),
  );

  const activeSlot =
    (resolvedParams.slotId
      ? slots.find((s) => s.id === resolvedParams.slotId)
      : undefined) ??
    slots[0] ??
    null;

  const session = activeSlot
    ? await gradingRepository.createOrGetSession(activeSlot.id)
    : null;

  const committeeMembers = activeSlot?.committee?.members ?? [];
  const grades = session?.grades ?? [];

  const memberRows: CommitteeMemberGradeRow[] = committeeMembers.map((m) => {
    const existingGrade = grades.find((g) => g.memberId === m.userId);
    return {
      memberId: m.userId,
      name: m.user.name ?? m.user.email,
      role: m.role,
      currentGrade: existingGrade ? existingGrade.value : null,
      criterion: existingGrade?.criterion,
      weight: existingGrade?.weight,
    };
  });

  const { average, formatted } = computeLiveMean(
    grades.map((g) => ({ value: g.value, weight: g.weight })),
  );

  const isClosed = session?.state === "CLOSED";
  const validGradesCount = memberRows.filter(
    (m) => m.currentGrade !== null,
  ).length;
  const isPresident = canActorCloseSession(user, committeeMembers).allowed;
  const canClose =
    !isClosed &&
    isPresident &&
    memberRows.length > 0 &&
    validGradesCount === memberRows.length;

  const minutesDownloadUrl = session?.minutes?.pdfKey
    ? createDownloadUrl(session.minutes.pdfKey, user.id)
    : null;

  const slotsByDay = new Map<string, { label: string; items: typeof slots }>();
  for (const slot of slots) {
    const key = dayKey(slot.date);
    const existing = slotsByDay.get(key);
    if (existing) {
      existing.items.push(slot);
    } else {
      slotsByDay.set(key, {
        label: formatSessionDate(slot.date),
        items: [slot],
      });
    }
  }

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Committee grading</h2>
            <div className="cluster">
              {isStaff && (
                <Link
                  className="btn btn--outline btn--sm"
                  href={showAll ? "/gradebook" : "/gradebook?scope=all"}
                >
                  {showAll ? "My committees" : "All committees"}
                </Link>
              )}
              {session && (
                <StatusBadge
                  status={isClosed ? "approved" : "pending"}
                  label={isClosed ? "Grades locked" : "Live session"}
                />
              )}
            </div>
          </div>

          {slots.length === 0 || !activeSlot || !session ? (
            <EmptyState
              title="No defense sessions assigned"
              text={
                isStaff && !showAll
                  ? "You are not assigned to any committee slots. Switch to All committees to inspect other sessions."
                  : "Defense slots and committees must be scheduled before opening the gradebook."
              }
              action={
                isStaff && !showAll ? (
                  <Link
                    className="btn btn--primary"
                    href="/gradebook?scope=all"
                  >
                    All committees
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              {memberRows.length === 0 ? (
                <EmptyState
                  title="No committee assigned"
                  text="Assign an examination committee to this defense slot before recording grades."
                />
              ) : (
                <GradeEntry
                  key={session.id}
                  gradingSessionId={session.id}
                  currentUserId={user.id}
                  members={memberRows}
                  isClosed={isClosed}
                />
              )}

              <SessionControls
                key={`${session.id}-controls`}
                gradingSessionId={session.id}
                isClosed={isClosed}
                canClose={canClose}
                isPresident={isPresident}
                minutesDownloadUrl={minutesDownloadUrl}
              />
            </>
          )}
        </section>
      </main>

      <aside className="workspace__rail">
        {slots.length > 0 && (
          <Panel id="grade-candidates" title="Defense sessions">
            <nav className="stack" aria-label="Select candidate">
              {Array.from(slotsByDay.entries()).map(([key, group]) => (
                <div key={key} className="stack">
                  <div className="section__count">{group.label}</div>
                  <div className="records">
                    {group.items.map((slot) => {
                      const isSelected = activeSlot?.id === slot.id;
                      const candidateLabel =
                        slot.thesis?.student.user.name ??
                        `Slot ${slot.startTime}`;
                      const memberCount = slot.committee?.members.length ?? 0;
                      const summary = summaryBySlotId.get(slot.id);
                      const isSlotClosed =
                        summary?.state === "CLOSED" ||
                        slot.gradingSession?.state === "CLOSED";
                      const enteredCount =
                        slot.id === activeSlot?.id
                          ? validGradesCount
                          : (summary?._count.grades ?? 0);
                      const href = showAll
                        ? `/gradebook?slotId=${encodeURIComponent(slot.id)}&scope=all`
                        : `/gradebook?slotId=${encodeURIComponent(slot.id)}`;

                      return (
                        <Link
                          key={slot.id}
                          href={href}
                          className="record"
                          aria-current={isSelected ? "page" : undefined}
                          style={{ textDecoration: "none" }}
                        >
                          <div className="record__main">
                            <span className="person__name">
                              {candidateLabel}
                            </span>
                            <span className="person__sub">
                              {slot.startTime} · Room {slot.room}
                            </span>
                          </div>
                          <div className="record__end">
                            {isSlotClosed ? (
                              <StatusBadge
                                status="complete"
                                label="Finalized"
                              />
                            ) : (
                              <StatusBadge
                                status={isSelected ? "submitted" : "pending"}
                                label={`${enteredCount}/${memberCount} grades`}
                              />
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </Panel>
        )}

        {activeSlot && session ? (
          <>
            <Panel id="grade-average-panel" title="Committee average">
              <LiveAverage
                defenseSlotId={activeSlot.id}
                average={session.finalAverage ?? (average > 0 ? average : null)}
                formatted={
                  session.finalAverage !== null
                    ? session.finalAverage.toFixed(2)
                    : formatted
                }
                isClosed={isClosed}
                totalGradesEntered={validGradesCount}
                expectedGradesCount={memberRows.length}
              />
            </Panel>

            <Panel id="grade-candidate" title="Candidate details">
              <div className="kv">
                <div className="kv__row">
                  <span className="kv__key">Student</span>
                  <span className="kv__value">
                    {activeSlot.thesis?.student.user.name ?? "Unassigned"}
                  </span>
                </div>
                <div className="kv__row">
                  <span className="kv__key">Topic</span>
                  <span className="kv__value">
                    {activeSlot.thesis?.title ?? "Not recorded"}
                  </span>
                </div>
                <div className="kv__row">
                  <span className="kv__key">Committee</span>
                  <span className="kv__value">
                    {activeSlot.committee?.name ?? "Not assigned"}
                  </span>
                </div>
                <div className="kv__row">
                  <span className="kv__key">Session</span>
                  <span className="kv__value">
                    {formatSessionDate(activeSlot.date)}, {activeSlot.startTime}
                    , Room {activeSlot.room}
                  </span>
                </div>
              </div>
            </Panel>
          </>
        ) : (
          <Panel id="grade-candidate" title="Candidate details">
            <p className="muted-block">No defense sessions scheduled yet.</p>
          </Panel>
        )}
      </aside>
    </div>
  );
}
