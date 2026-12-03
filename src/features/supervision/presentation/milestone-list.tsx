"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { DateChip } from "@/core/ui/date-chip";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { StatusBadge } from "@/core/ui/status-badge";
import { deleteMilestoneAction, toggleMilestoneAction } from "../actions";
import {
  classifyMilestoneUrgency,
  type MilestoneView,
} from "../domain/milestone";

export interface MilestoneListProps {
  milestones: MilestoneView[];
  canToggle?: boolean;
  canDelete?: boolean;
  showStudent?: boolean;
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

  return (
    <div className="milestones">
      {milestones.map((milestone) => {
        const done = milestone.state === "COMPLETED";
        const urgency = classifyMilestoneUrgency(
          milestone.dueAt,
          milestone.state,
        );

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
                <span className="person__sub">{milestone.studentName}</span>
              )}
              {milestone.description && (
                <span className="muted">{milestone.description}</span>
              )}
            </div>
            <div className="milestone__actions">
              {urgency === "completed" ? (
                <StatusBadge status="complete" />
              ) : urgency === "overdue" ? (
                <StatusBadge status="rejected" label="Overdue" />
              ) : urgency === "due-soon" ? (
                <StatusBadge status="needs-work" label="Due soon" />
              ) : (
                <StatusBadge status="pending" />
              )}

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

      {error && (
        <p role="alert" className="muted">
          {error}
        </p>
      )}
    </div>
  );
}
