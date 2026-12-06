"use client";

import React from "react";
import { Button } from "@/core/ui/button";
import { Icon } from "@/core/ui/icon";
import { PageTopbarTriggers, useInspector } from "@/core/ui/inspector";
import { BrailleBar } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import type { MilestoneView } from "../../domain/milestone";
import { MilestoneList } from "../milestone-list";
import type { ThesisInspectorProps } from "./thesis-view/inspectors";
import {
  useThesisTriggers,
  useTopicInspector,
} from "./thesis-view/use-inspectors";

export interface StudentThesisViewProps extends ThesisInspectorProps {
  studentFirstName?: string;
  thesisTitle: string;
  milestones: MilestoneView[];
  draftsSection: React.ReactNode;
}

function MilestoneProgress({ milestones }: { milestones: MilestoneView[] }) {
  const completedCount = milestones.filter(
    (m) => m.state === "COMPLETED",
  ).length;
  const pct =
    milestones.length > 0
      ? Math.round((completedCount / milestones.length) * 100)
      : 0;

  return (
    <div className="milestone-bar">
      <span className="milestone-bar__count">
        <Icon name="check-circle-line" small />
        <span>
          {completedCount} of {milestones.length}
        </span>
      </span>
      <div className="milestone-bar__track">
        <BrailleBar
          label="Milestone completion"
          value={completedCount}
          max={milestones.length}
        />
      </div>
      <span className="mono muted">{pct}%</span>
    </div>
  );
}

function ThesisCard({
  thesisTitle,
  milestones,
  onOpenTopic,
}: {
  thesisTitle: string;
  milestones: MilestoneView[];
  onOpenTopic: () => void;
}) {
  return (
    <article className="card">
      <div className="card__head">
        <div className="card__identity">
          <span className="card__icon" aria-hidden="true">
            <Icon name="book-2-line" />
          </span>
          <h2 className="card__title">{thesisTitle}</h2>
        </div>
        <div className="cluster">
          <StatusBadge status="approved" />
          <Button size="sm" onClick={onOpenTopic}>
            Topic details
          </Button>
        </div>
      </div>

      {milestones.length > 0 ? (
        <MilestoneProgress milestones={milestones} />
      ) : null}

      <MilestoneList milestones={milestones} canToggle={false} variant="tree" />
    </article>
  );
}

export function StudentThesisView(props: StudentThesisViewProps) {
  const { studentFirstName, thesisTitle, milestones, draftsSection } = props;
  const { toggleInspector } = useInspector();
  const openTopic = useTopicInspector(toggleInspector, props);
  const triggers = useThesisTriggers(toggleInspector, props);
  const subtitle = studentFirstName
    ? `Welcome back, ${studentFirstName}`
    : null;

  return (
    <main className="stack" id="main">
      <PageTopbarTriggers items={triggers} subtitle={subtitle} />

      <ThesisCard
        thesisTitle={thesisTitle}
        milestones={milestones}
        onOpenTopic={openTopic}
      />

      {draftsSection}
    </main>
  );
}
