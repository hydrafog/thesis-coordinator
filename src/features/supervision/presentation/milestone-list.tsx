"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { DateChip } from "@/core/ui/date-chip";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { StatusBadge, type Tone } from "@/core/ui/status-badge";
import { deleteMilestoneAction, toggleMilestoneAction } from "../actions";
import {
  DEFAULT_REMINDER_WINDOW_DAYS,
  daysUntilDue,
  type MilestoneView,
} from "../domain/milestone";

export interface MilestoneListProps {
  milestones: MilestoneView[];
  canToggle?: boolean;
  canDelete?: boolean;
  showStudent?: boolean;
}

type UrgencyBucket = "overdue" | "due-soon" | "upcoming" | "completed";

interface UrgencyGroupMeta {
  key: UrgencyBucket;
  title: string;
  badgeLabel: string;
  badgeTone: Tone;
  badgeStatus: string;
}

const URGENCY_GROUPS: readonly UrgencyGroupMeta[] = [
  {
    key: "overdue",
    title: "Overdue",
    badgeLabel: "Overdue",
    badgeTone: "danger",
    badgeStatus: "rejected",
  },
  {
    key: "due-soon",
    title: "Due soon",
    badgeLabel: "Due soon",
    badgeTone: "warning",
    badgeStatus: "needs-work",
  },
  {
    key: "upcoming",
    title: "Upcoming",
    badgeLabel: "Upcoming",
    badgeTone: "neutral",
    badgeStatus: "pending",
  },
  {
    key: "completed",
    title: "Done",
    badgeLabel: "Done",
    badgeTone: "success",
    badgeStatus: "complete",
  },
];

function classifyBucket(milestone: MilestoneView, now: Date): UrgencyBucket {
  if (milestone.state === "COMPLETED") {
    return "completed";
  }
  const dueMs = new Date(milestone.dueAt).getTime();
  if (dueMs < now.getTime()) {
    return "overdue";
  }
  if (daysUntilDue(milestone.dueAt, now) <= DEFAULT_REMINDER_WINDOW_DAYS) {
    return "due-soon";
  }
  return "upcoming";
}

export function MilestoneList({
  milestones,
  canToggle = true,
  canDelete = false,
  showStudent = false,
}: MilestoneListProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (milestones.length === 0) {
    return (
      <EmptyState
        title="No milestones scheduled"
        text="Milestones appear once your coordinator sets chapter and final submission deadlines."
      />
    );
  }

  function handleToggle(milestoneId: string) {
    setError(null);
    startTransition(async () => {
      const result = await toggleMilestoneAction({ milestoneId });
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleDelete(milestoneId: string) {
    setError(null);
    startTransition(async () => {
      const result = await deleteMilestoneAction({ milestoneId });
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  const now = new Date();
  const grouped: Record<UrgencyBucket, MilestoneView[]> = {
    overdue: [],
    "due-soon": [],
    upcoming: [],
    completed: [],
  };

  for (const milestone of milestones) {
    grouped[classifyBucket(milestone, now)].push(milestone);
  }

  for (const bucket of Object.values(grouped)) {
    bucket.sort(
      (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
    );
  }

  const visibleGroups = URGENCY_GROUPS.filter(
    (group) => grouped[group.key].length > 0,
  );

  return (
    <div className="stack">
      {visibleGroups.map((group) => {
        const items = grouped[group.key];
        return (
          <div key={group.key} className="section">
            <div className="section__head">
              <div className="cluster">
                <StatusBadge
                  status={group.badgeStatus}
                  tone={group.badgeTone}
                  label={group.title}
                />
                <span className="section__count">
                  {items.length}{" "}
                  {items.length === 1 ? "milestone" : "milestones"}
                </span>
              </div>
            </div>

            <div className="milestones">
              {items.map((milestone) => {
                const done = milestone.state === "COMPLETED";

                return (
                  <div key={milestone.id} className="milestone">
                    <span
                      className="milestone__mark"
                      data-done={done}
                      aria-hidden="true"
                    />
                    <DateChip date={milestone.dueAt} />
                    <div className="milestone__info">
                      <span className="person__name">{milestone.title}</span>
                      {showStudent && (
                        <span className="person__sub">
                          {milestone.studentName}
                        </span>
                      )}
                      {milestone.description && (
                        <span className="muted">{milestone.description}</span>
                      )}
                    </div>
                    <div className="milestone__actions">
                      <StatusBadge
                        status={group.badgeStatus}
                        tone={group.badgeTone}
                        label={group.badgeLabel}
                      />

                      {canToggle && (
                        <Button
                          size="sm"
                          variant={done ? "ghost" : "outline"}
                          disabled={isPending}
                          onClick={() => handleToggle(milestone.id)}
                        >
                          {done ? "Reopen" : "Mark done"}
                        </Button>
                      )}

                      {canDelete && (
                        <Button
                          label="Delete milestone"
                          size="sm"
                          variant="ghost"
                          iconOnly
                          icon={<Icon name="close-line" small />}
                          disabled={isPending}
                          onClick={() => handleDelete(milestone.id)}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {error && (
        <p role="alert" className="muted">
          {error}
        </p>
      )}
    </div>
  );
}
