import React from "react";
import { Metric } from "@/core/ui/metric";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import { DeleteCommitteeButton } from "../committee-controls";
import type { CommitteeRow } from "./data";

export function CommitteeMetrics({
  committees,
}: {
  committees: CommitteeRow[];
}) {
  const totalMembers = committees.reduce(
    (sum, committee) => sum + committee.members.length,
    0,
  );
  const totalSlots = committees.reduce(
    (sum, committee) => sum + committee._count.defenseSlots,
    0,
  );

  return (
    <section className="card">
      <div className="metrics">
        <Metric label="Committees" value={committees.length} />
        <Metric label="Assigned members" value={totalMembers} />
        <Metric label="Scheduled slots" value={totalSlots} />
      </div>
    </section>
  );
}

export function CommitteeSection({ committee }: { committee: CommitteeRow }) {
  const slotCount = committee._count.defenseSlots;
  return (
    <section className="section">
      <div className="section__head">
        <h3 className="person__name">{committee.name}</h3>
        <div className="cluster">
          <span className="mono muted">
            {committee.members.length}{" "}
            {committee.members.length === 1 ? "member" : "members"}
          </span>
          <StatusBadge
            status={slotCount > 0 ? "submitted" : "draft"}
            label={`${slotCount} ${slotCount === 1 ? "slot" : "slots"}`}
          />
          {slotCount === 0 ? (
            <DeleteCommitteeButton
              committeeId={committee.id}
              committeeName={committee.name}
            />
          ) : null}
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
                    ? "Committee chair"
                    : "Committee member"
                }
                size="sm"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
