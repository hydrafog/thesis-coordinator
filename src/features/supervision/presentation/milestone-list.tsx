"use client";

import { Button } from "@/core/ui/button";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import { StatusBadge } from "@/core/ui/status-badge";
import type { MilestoneView } from "../domain/milestone";
import { useMilestoneActions } from "./milestone-list/use-actions";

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

function TreeMilestoneRow({
  item,
  canToggle,
  isPending,
  onToggle,
}: {
  item: MilestoneView;
  canToggle: boolean;
  isPending: boolean;
  onToggle: (id: string) => void;
}) {
  const done = item.state === "COMPLETED";
  const inner = (
    <>
      <span className="tree-check__left">
        <span className="tree-check__box" aria-hidden="true">
          {done ? <Icon name="checkbox-fill" small /> : null}
        </span>
        <span className="tree-check__label">{item.title}</span>
      </span>
      <span className="mono muted">{formatDueDate(item.dueAt)}</span>
    </>
  );

  if (!canToggle) {
    return (
      <div
        className="tree-check tree-check--readonly"
        data-done={done || undefined}
      >
        {inner}
      </div>
    );
  }

  return (
    <button
      className="tree-check"
      type="button"
      disabled={isPending}
      aria-pressed={done}
      onClick={() => onToggle(item.id)}
    >
      {inner}
    </button>
  );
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
      {items.map((item) => (
        <li key={item.id} className="tree-branch">
          <TreeMilestoneRow
            item={item}
            canToggle={canToggle}
            isPending={isPending}
            onToggle={onToggle}
          />
        </li>
      ))}
    </ul>
  );
}

function MilestoneError({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="feedback feedback--error">
      {error}
    </p>
  ) : null;
}

interface ListMilestoneRowProps {
  milestone: MilestoneView;
  showStudent: boolean;
  canToggle: boolean;
  canDelete: boolean;
  isPending: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

function ListMilestoneRow({
  milestone,
  showStudent,
  canToggle,
  canDelete,
  isPending,
  onToggle,
  onDelete,
}: ListMilestoneRowProps) {
  const done = milestone.state === "COMPLETED";
  return (
    <div className="milestone">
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
            onClick={() => onToggle(milestone.id)}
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
            onClick={() => onDelete(milestone.id)}
          />
        ) : null}
      </div>
    </div>
  );
}

function ListMilestoneItems({
  items,
  ...rowProps
}: Omit<ListMilestoneRowProps, "milestone"> & { items: MilestoneView[] }) {
  return (
    <div className="milestones">
      {items.map((milestone) => (
        <ListMilestoneRow
          key={milestone.id}
          milestone={milestone}
          {...rowProps}
        />
      ))}
    </div>
  );
}

function EmptyMilestones() {
  return (
    <EmptyState
      title="No deadlines yet"
      text="Milestones appear once your advisor adds chapter and final submission deadlines."
    />
  );
}

export function MilestoneList({
  milestones,
  canToggle = true,
  canDelete = false,
  showStudent = false,
  variant = "list",
}: MilestoneListProps) {
  const { error, isPending, handleToggle, handleDelete } =
    useMilestoneActions();

  if (milestones.length === 0) {
    return <EmptyMilestones />;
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
        <MilestoneError error={error} />
      </div>
    );
  }

  return (
    <div className="stack">
      <ListMilestoneItems
        items={sorted}
        showStudent={showStudent}
        canToggle={canToggle}
        canDelete={canDelete}
        isPending={isPending}
        onToggle={handleToggle}
        onDelete={handleDelete}
      />
      <MilestoneError error={error} />
    </div>
  );
}
