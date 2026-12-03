import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session";
import { prisma } from "@/core/db/prisma";
import { EmptyState } from "@/core/ui/empty-state";
import { Panel } from "@/core/ui/panel";
import { StatusBadge } from "@/core/ui/status-badge";

export const dynamic = "force-dynamic";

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

          {finalAverage !== null ? (
            <div>
              <p className="grades__result num">{finalAverage.toFixed(2)}</p>
              <p className="muted">Final grade out of 10</p>
            </div>
          ) : (
            <EmptyState
              title="No published grade yet"
              text="The committee gradebook has not been closed yet. Results will appear here once finalized."
            />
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
                {slot
                  ? slot.date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "UTC",
                    })
                  : "Not scheduled"}
              </span>
            </div>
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
