import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { prisma } from "@/core/db/prisma";
import { createDownloadUrl } from "@/core/storage/signed-url";
import { Icon } from "@/core/ui/icon";
import { Panel } from "@/core/ui/panel";
import { StatusBadge } from "@/core/ui/status-badge";

export const dynamic = "force-dynamic";

function formatDefenseDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function StudentResultsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }

  const student = await prisma.studentProfile.findUnique({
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
        },
      },
    },
  });

  const thesis = student?.theses[0] ?? null;
  const slot = thesis?.defenseSlot ?? null;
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

  const progressSteps: Array<{
    number: number;
    title: string;
    detail: string;
    state: "done" | "active" | "pending";
  }> = [
    {
      number: 1,
      title: "Defense Scheduled",
      detail: slot
        ? `${formatDefenseDate(slot.date)}, ${slot.startTime} · Room ${slot.room}`
        : "Waiting for secretary to assign your defense slot.",
      state: slot ? "done" : "active",
    },
    {
      number: 2,
      title: "Committee Grading",
      detail: isFinalized
        ? "Committee evaluation complete."
        : session?.state === "OPEN"
          ? `Grading session is open${slot?.committee?.name ? ` (${slot.committee.name})` : ""}.`
          : slot
            ? "Starts once the committee opens grading on defense day."
            : "Begins after your defense slot is scheduled.",
      state: isFinalized ? "done" : slot ? "active" : "pending",
    },
    {
      number: 3,
      title: "Final Grade Published",
      detail: isFinalized
        ? "Official average and defense minutes are finalized."
        : "Your final average and signed minutes will appear here once closed.",
      state: isFinalized ? "done" : "pending",
    },
  ];

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Defense result</h2>
            <StatusBadge
              status={isFinalized ? "approved" : "pending"}
              label={isFinalized ? "Finalized" : "Pending"}
            />
          </div>

          {isFinalized && finalAverage !== null ? (
            <div className="form-grid">
              <div className="split">
                <div>
                  <p className="grades__result num">
                    {finalAverage.toFixed(2)}
                  </p>
                  <p className="muted">Final committee average out of 10</p>
                </div>
                <div className="kv">
                  <div className="kv__row">
                    <span className="kv__key">Defense date</span>
                    <span className="kv__value">
                      {slot ? formatDefenseDate(slot.date) : "Not recorded"}
                    </span>
                  </div>
                  <div className="kv__row">
                    <span className="kv__key">Room</span>
                    <span className="kv__value">
                      {slot?.room ? `Room ${slot.room}` : "Not recorded"}
                    </span>
                  </div>
                  <div className="kv__row">
                    <span className="kv__key">Committee</span>
                    <span className="kv__value">
                      {slot?.committee?.name ?? "Not recorded"}
                    </span>
                  </div>
                </div>
              </div>

              {minutesPdfUrl && (
                <div className="cluster">
                  <a className="btn btn--primary" href={minutesPdfUrl}>
                    <Icon name="document-2-line" small />
                    <span>Download Official Minutes (PDF)</span>
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="form-grid">
              <p className="muted">
                Your final grade will be published here once the committee
                closes the grading session.
              </p>

              <ol className="stepper" aria-label="Grading progress">
                {progressSteps.map((step) => (
                  <li
                    key={step.title}
                    className="stepper__step"
                    data-state={step.state}
                    aria-current={step.state === "active" ? "step" : undefined}
                  >
                    <div className="split">
                      <span className="person__name">
                        {step.number}. {step.title}
                      </span>
                      <StatusBadge
                        status={
                          step.state === "done"
                            ? "complete"
                            : step.state === "active"
                              ? "submitted"
                              : "pending"
                        }
                        label={
                          step.state === "done"
                            ? "Done"
                            : step.state === "active"
                              ? "In progress"
                              : "Pending"
                        }
                      />
                    </div>
                    <span className="person__sub">{step.detail}</span>
                  </li>
                ))}
              </ol>

              {!slot && (
                <div className="cluster">
                  <Link className="btn btn--outline btn--sm" href="/defense">
                    Check defense dossier
                  </Link>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="my-grade-status" title="Evaluation">
          <div className="kv">
            <div className="kv__row">
              <span className="kv__key">Status</span>
              <span>
                <StatusBadge
                  status={isFinalized ? "approved" : "pending"}
                  label={isFinalized ? "Finalized" : "Pending"}
                />
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Thesis</span>
              <span className="kv__value">
                {thesis?.title ?? "Not recorded"}
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Committee</span>
              <span className="kv__value">
                {slot?.committee?.name ?? "Not assigned"}
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Defense date</span>
              <span className="kv__value">
                {slot ? formatDefenseDate(slot.date) : "Not scheduled"}
              </span>
            </div>
            {slot?.room && (
              <div className="kv__row">
                <span className="kv__key">Room</span>
                <span className="kv__value">Room {slot.room}</span>
              </div>
            )}
            <div className="kv__row">
              <span className="kv__key">Calculation</span>
              <span className="kv__value">Committee average</span>
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
