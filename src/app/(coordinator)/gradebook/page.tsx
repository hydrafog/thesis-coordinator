import React from "react";
import Link from "next/link";
import { EmptyState } from "@/core/ui/empty-state";
import { Panel } from "@/core/ui/panel";
import { StatusBadge } from "@/core/ui/status-badge";
import { slotRepository } from "@/features/defense/data/slot-repository";
import { gradingRepository } from "@/features/grading/data/grading-repository";
import { computeLiveMean } from "@/features/grading/domain/grading-session";
import {
  GradeEntry,
  type CommitteeMemberGradeRow,
} from "@/features/grading/presentation/grade-entry";
import { LiveAverage } from "@/features/grading/presentation/live-average";
import { SessionControls } from "@/features/grading/presentation/session-controls";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{ slotId?: string }>;
}

function formatSessionDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function GradebookPage({ searchParams }: PageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const slots = await slotRepository.findAll();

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
  const canClose =
    !isClosed &&
    memberRows.length > 0 &&
    validGradesCount === memberRows.length;

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Committee grading</h2>
            {session && (
              <StatusBadge
                status={isClosed ? "approved" : "pending"}
                label={isClosed ? "Grades locked" : "Live session"}
              />
            )}
          </div>

          {slots.length === 0 || !activeSlot || !session ? (
            <EmptyState
              title="No defense sessions available"
              text="Defense slots and committees must be scheduled before opening the gradebook."
            />
          ) : (
            <>
              {slots.length > 1 && (
                <nav className="tabs" aria-label="Select candidate">
                  {slots.map((slot) => {
                    const isSelected = slot.id === activeSlot.id;
                    const candidateLabel =
                      slot.thesis?.student.user.name ??
                      `Slot ${slot.startTime}`;
                    return (
                      <Link
                        key={slot.id}
                        href={`/gradebook?slotId=${encodeURIComponent(slot.id)}`}
                        className={
                          isSelected
                            ? "btn btn--primary btn--sm"
                            : "btn btn--sm"
                        }
                        aria-current={isSelected ? "page" : undefined}
                      >
                        {candidateLabel}
                      </Link>
                    );
                  })}
                </nav>
              )}

              {memberRows.length === 0 ? (
                <EmptyState
                  title="No committee assigned"
                  text="Assign an examination committee to this defense slot before recording grades."
                />
              ) : (
                <GradeEntry
                  key={session.id}
                  gradingSessionId={session.id}
                  members={memberRows}
                  isClosed={isClosed}
                />
              )}

              <SessionControls
                key={session.id}
                gradingSessionId={session.id}
                isClosed={isClosed}
                canClose={canClose}
                minutesKey={session.minutes?.pdfKey}
              />
            </>
          )}
        </section>
      </main>

      <aside className="workspace__rail">
        {activeSlot && session ? (
          <>
            <Panel id="grade-average-panel" title="Committee average">
              <LiveAverage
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
