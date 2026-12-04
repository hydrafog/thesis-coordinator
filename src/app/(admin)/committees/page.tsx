import React from "react";
import { prisma } from "@/core/db/prisma";
import { EmptyState } from "@/core/ui/empty-state";
import { Panel } from "@/core/ui/panel";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import { CommitteeControls, DeleteCommitteeButton } from "./committee-controls";

export const dynamic = "force-dynamic";

export default async function CommitteesPage() {
  const [committees, users] = await Promise.all([
    prisma.committee.findMany({
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            defenseSlots: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const totalMembers = committees.reduce(
    (sum, committee) => sum + committee.members.length,
    0,
  );
  const presidentsCount = committees.reduce(
    (sum, committee) =>
      sum + committee.members.filter((m) => m.role === "PRESIDENT").length,
    0,
  );
  const totalSlots = committees.reduce(
    (sum, committee) => sum + committee._count.defenseSlots,
    0,
  );

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        <section className="card">
          <div className="section__head">
            <h2 className="section__label">Defense committees</h2>
            <CommitteeControls users={users} />
          </div>

          {committees.length === 0 ? (
            <EmptyState
              title="No committees configured"
              text="Create an evaluation committee with a president and members to begin scheduling defenses."
            />
          ) : (
            <div className="stack">
              {committees.map((committee) => {
                const slotCount = committee._count.defenseSlots;
                return (
                  <section key={committee.id} className="section">
                    <div className="section__head">
                      <h3 className="person__name">{committee.name}</h3>
                      <div className="cluster">
                        <StatusBadge
                          status="approved"
                          label={`${committee.members.length} ${committee.members.length === 1 ? "member" : "members"}`}
                        />
                        <StatusBadge
                          status={slotCount > 0 ? "submitted" : "draft"}
                          label={`${slotCount} ${slotCount === 1 ? "scheduled slot" : "scheduled slots"}`}
                        />
                        {slotCount === 0 && (
                          <DeleteCommitteeButton
                            committeeId={committee.id}
                            committeeName={committee.name}
                          />
                        )}
                      </div>
                    </div>
                    <div className="records">
                      {committee.members.map((m) => (
                        <div key={m.id} className="record">
                          <div className="record__main">
                            <Person
                              name={m.user.name ?? m.user.email}
                              sub={
                                m.role === "PRESIDENT"
                                  ? "President"
                                  : "Committee member"
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <aside className="workspace__rail">
        <Panel id="committees-summary" title="Committees overview">
          <div className="kv">
            <div className="kv__row">
              <span className="kv__key">Committees</span>
              <span className="kv__value num">{committees.length}</span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Presidents</span>
              <span className="kv__value num">{presidentsCount}</span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Assigned members</span>
              <span className="kv__value num">{totalMembers}</span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Scheduled slots</span>
              <span className="kv__value num">{totalSlots}</span>
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
