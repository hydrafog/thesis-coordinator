"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { StatusBadge } from "@/core/ui/status-badge";
import { deleteMilestoneAction, toggleMilestoneAction } from "../actions";
import type { MilestoneView } from "../domain/milestone";

export interface MilestoneListProps {
  milestones: MilestoneView[];
  canToggle?: boolean;
  canDelete?: boolean;
  showStudent?: boolean;
  variant?: "tree" | "list";
}

function formatDueDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function TreeMilestoneItems({
  items,
  canToggle,
  isPending,
  onToggle,
}: {
  items: MilestoneView[];
  canToggle: boolean;
  isPending: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <ul className="tree-list">
      {items.map((item) => {
        const done = item.state === "COMPLETED";
        return (
          <li key={item.id} className="tree-branch">
            <button
              className="tree-check"
              type="button"
              disabled={!canToggle || isPending}
              aria-pressed={done}
              onClick={() => onToggle(item.id)}
            >
              <span className="tree-check__left">
                <span className="tree-check__box" aria-hidden="true">
                  {done ? <Icon name="checkbox-fill" small /> : null}
                </span>
                <span className="tree-check__label">{item.title}</span>
              </span>
              <span className="mono muted">{formatDueDate(item.dueAt)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function MilestoneList({
  milestones,
  canToggle = true,
  canDelete = false,
  showStudent = false,
  variant = "list",
}: MilestoneListProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (milestones.length === 0) {
    return (
      <EmptyState
        title="No deadlines yet"
        text="Milestones appear once your advisor adds chapter and final submission deadlines."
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

  const sorted = [...milestones].sort(
    (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
  );

  if (variant === "tree") {
    return (
      <div className="stack">
        <TreeMilestoneItems
          items={sorted}
          canToggle={canToggle}
          isPending={isPending}
          onToggle={handleToggle}
        />
        {error ? (
          <p role="alert" className="feedback feedback--error">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="milestones">
        {sorted.map((milestone) => {
          const done = milestone.state === "COMPLETED";
          return (
            <div key={milestone.id} className="milestone">
              <div className="milestone__info">
                <span className="person__name">{milestone.title}</span>
                <span className="person__sub">
                  {showStudent ? `${milestone.studentName}, ` : ""}due{" "}
                  {formatDueDate(milestone.dueAt)}
                </span>
              </div>
              <div className="milestone__actions">
                <StatusBadge status={done ? "complete" : "pending"} />
                {canToggle ? (
                  <Button
                    size="sm"
                    variant={done ? "ghost" : "secondary"}
                    disabled={isPending}
                    onClick={() => handleToggle(milestone.id)}
                  >
                    {done ? "Reopen" : "Mark done"}
                  </Button>
                ) : null}
                {canDelete ? (
                  <Button
                    label="Delete deadline"
                    size="sm"
                    variant="ghost"
                    iconOnly
                    icon={<Icon name="close-line" small />}
                    disabled={isPending}
                    onClick={() => handleDelete(milestone.id)}
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="feedback feedback--error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
