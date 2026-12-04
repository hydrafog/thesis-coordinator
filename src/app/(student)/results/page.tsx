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
    title: string;
    detail: string;
    status: "complete" | "submitted" | "pending";
    isCurrent: boolean;
  }> = [
    {
      title: "Defense schedule",
      detail: slot
        ? `${formatDefenseDate(slot.date)}, ${slot.startTime}, Room ${slot.room}`
        : "Not scheduled",
      status: slot ? "complete" : "pending",
      isCurrent: !slot,
    },
    {
      title: "Committee grading",
      detail: isFinalized
        ? "Evaluation recorded"
        : session?.state === "OPEN"
          ? `Grading session open${slot?.committee?.name ? ` (${slot.committee.name})` : ""}`
          : "Starts after defense slot is scheduled",
      status: isFinalized
        ? "complete"
        : session?.state === "OPEN"
          ? "submitted"
          : "pending",
      isCurrent: Boolean(slot) && !isFinalized,
    },
    {
      title: "Final grade",
      detail: isFinalized
        ? "Official average and defense minutes available"
        : "Published once the committee closes grading",
      status: isFinalized ? "complete" : "pending",
      isCurrent: false,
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

              <ol className="records" aria-label="Grading progress">
                {progressSteps.map((step) => (
                  <li
                    key={step.title}
                    className="record"
                    aria-current={step.isCurrent ? "step" : undefined}
                  >
                    <div className="record__main">
                      <span className="person__name">{step.title}</span>
                      <span className="person__sub">{step.detail}</span>
                    </div>
                    <StatusBadge status={step.status} />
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
