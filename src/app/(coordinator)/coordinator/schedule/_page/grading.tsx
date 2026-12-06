import React from "react";
import Link from "next/link";
import type { SessionUser } from "@/core/auth/session";
import { EmptyState } from "@/core/ui/empty-state";
import { StatusBadge } from "@/core/ui/status-badge";
import { gradingRepository } from "@/features/grading/data/grading-repository";
import { GradeEntry } from "@/features/grading/presentation/grade-entry";
import { LiveAverage } from "@/features/grading/presentation/live-average";
import { SessionControls } from "@/features/grading/presentation/session-controls";
import {
  deriveGradingState,
  selectGradingSlots,
  type GradingSession,
  type GradingState,
  type SlotRecord,
} from "./grading-state";

function NoCandidatesCard({
  isStaff,
  showAll,
}: {
  isStaff: boolean;
  showAll: boolean;
}) {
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

function GradingHeader({
  activeSlot,
  isStaff,
  showAll,
  isClosed,
}: {
  activeSlot: SlotRecord;
  isStaff: boolean;
  showAll: boolean;
  isClosed: boolean;
}) {
  return (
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
  );
}

function CandidateTabs({
  slots,
  activeSlotId,
  showAll,
}: {
  slots: SlotRecord[];
  activeSlotId: string;
  showAll: boolean;
}) {
  return (
    <nav className="tabs" aria-label="Select defense candidate">
      {slots.map((slot) => (
        <Link
          key={slot.id}
          className="tab"
          href={`/coordinator/schedule?tab=grading&slotId=${encodeURIComponent(slot.id)}${showAll ? "&scope=all" : ""}`}
          aria-pressed={slot.id === activeSlotId}
        >
          {slot.thesis?.student.user.name ?? "Candidate"}
        </Link>
      ))}
    </nav>
  );
}

function GradingSessionBody({
  user,
  activeSlotId,
  session,
  grading,
}: {
  user: SessionUser;
  activeSlotId: string;
  session: GradingSession;
  grading: GradingState;
}) {
  const { memberRows, average, formatted, isClosed, validCount } = grading;
  return (
    <>
      <LiveAverage
        defenseSlotId={activeSlotId}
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
        canClose={grading.canClose}
        isPresident={grading.isPresident}
        minutesDownloadUrl={grading.minutesUrl}
      />
    </>
  );
}

interface GradingPanelProps {
  user: SessionUser;
  activeSlot: SlotRecord;
  slots: SlotRecord[];
  session: GradingSession;
  isStaff: boolean;
  showAll: boolean;
  grading: GradingState;
}

function GradingPanel({
  user,
  activeSlot,
  slots,
  session,
  isStaff,
  showAll,
  grading,
}: GradingPanelProps) {
  return (
    <div className="stack">
      <section className="card">
        <GradingHeader
          activeSlot={activeSlot}
          isStaff={isStaff}
          showAll={showAll}
          isClosed={grading.isClosed}
        />

        {slots.length > 1 ? (
          <CandidateTabs
            slots={slots}
            activeSlotId={activeSlot.id}
            showAll={showAll}
          />
        ) : null}

        <GradingSessionBody
          user={user}
          activeSlotId={activeSlot.id}
          session={session}
          grading={grading}
        />
      </section>
    </div>
  );
}

export async function buildGradingView(
  user: SessionUser,
  allSlots: SlotRecord[],
  params: { slotId?: string; scope?: string },
): Promise<React.ReactNode> {
  const { isStaff, showAll, slots } = selectGradingSlots(
    user,
    allSlots,
    params.scope,
  );

  const activeSlot =
    (params.slotId ? slots.find((s) => s.id === params.slotId) : undefined) ??
    slots[0] ??
    null;

  if (slots.length === 0 || !activeSlot) {
    return <NoCandidatesCard isStaff={isStaff} showAll={showAll} />;
  }

  const session = await gradingRepository.createOrGetSession(activeSlot.id);
  const grading = deriveGradingState(user, activeSlot, session);

  return (
    <GradingPanel
      user={user}
      activeSlot={activeSlot}
      slots={slots}
      session={session}
      isStaff={isStaff}
      showAll={showAll}
      grading={grading}
    />
  );
}
