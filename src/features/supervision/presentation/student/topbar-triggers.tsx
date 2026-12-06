"use client";

import React, { useMemo } from "react";
import { EmptyState } from "@/core/ui/empty-state";
import { Icon } from "@/core/ui/icon";
import {
  PageTopbarTriggers,
  useInspector,
  type TopbarTriggerItem,
} from "@/core/ui/inspector";
import type { ProposalView } from "@/features/proposals/domain/proposal";
import { formatShortDate } from "@/lib/utils/date";
import type { MilestoneView } from "../../domain/milestone";

export interface AlertItem {
  id: string;
  icon: string;
  title: string;
  text: string;
  time: string;
}

export function AlertsInspectorBody({ items }: { items: AlertItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="No alerts right now"
        text="New messages, feedback, and proposal updates appear here."
      />
    );
  }
  return (
    <div className="updates-list">
      {items.map((item) => (
        <article key={item.id} className="update-row">
          <span className="update-row__badge" aria-hidden="true">
            <Icon name={item.icon} small />
          </span>
          <div className="update-row__body">
            <div className="split">
              <span className="update-row__title">{item.title}</span>
              <span className="mono muted">{item.time}</span>
            </div>
            <p className="update-row__text">{item.text}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function DeadlinesInspectorBody({
  milestones,
}: {
  milestones: MilestoneView[];
}) {
  if (milestones.length === 0) {
    return (
      <EmptyState
        title="No upcoming deadlines"
        text="All assigned milestones are complete."
      />
    );
  }
  return (
    <div className="records">
      {milestones.map((item) => (
        <div key={item.id} className="record">
          <div className="record__main">
            <span className="person__name">{item.title}</span>
            <span className="person__sub">{item.studentName}</span>
          </div>
          <span className="mono muted">{formatShortDate(item.dueAt)}</span>
        </div>
      ))}
    </div>
  );
}

function buildAdvisorAlerts(
  proposals: ProposalView[],
  openMilestones: MilestoneView[],
): AlertItem[] {
  const pendingAlerts = proposals
    .filter((p) => p.state === "SUBMITTED" || p.state === "CHANGES_REQUESTED")
    .map((p) => ({
      id: `proposal-${p.id}`,
      icon: "document-2-line",
      title: `${p.studentName} sent a topic request`,
      text: p.title,
      time: formatShortDate(p.updatedAt),
    }));
  const deadlineAlerts = openMilestones.slice(0, 2).map((m) => ({
    id: `milestone-${m.id}`,
    icon: "calendar-line",
    title: m.title,
    text: `${m.studentName}, due ${formatShortDate(m.dueAt)}`,
    time: formatShortDate(m.dueAt),
  }));
  return [...pendingAlerts, ...deadlineAlerts];
}

export function AdvisorTopbarTriggers({
  proposals,
  milestones,
}: {
  proposals: ProposalView[];
  milestones: MilestoneView[];
}) {
  const { toggleInspector } = useInspector();
  const openMilestones = useMemo(
    () => milestones.filter((m) => m.state === "PENDING"),
    [milestones],
  );
  const alerts = useMemo(
    () => buildAdvisorAlerts(proposals, openMilestones),
    [proposals, openMilestones],
  );

  const triggers = useMemo<TopbarTriggerItem[]>(
    () => [
      {
        id: "updates",
        label: alerts.length > 0 ? `Alerts (${alerts.length})` : "Alerts",
        icon: "notification-line",
        dot: alerts.length > 0,
        onSelect: () =>
          toggleInspector({
            id: "updates",
            title: "Alerts",
            subtitle: `${alerts.length} ${alerts.length === 1 ? "recent item" : "recent items"}`,
            body: <AlertsInspectorBody items={alerts} />,
          }),
      },
      {
        id: "deadlines",
        label: "Deadlines",
        icon: "calendar-line",
        onSelect: () =>
          toggleInspector({
            id: "deadlines",
            title: "Upcoming deadlines",
            subtitle: `${openMilestones.length} ${openMilestones.length === 1 ? "open deadline" : "open deadlines"}`,
            body: <DeadlinesInspectorBody milestones={openMilestones} />,
          }),
      },
    ],
    [alerts, openMilestones, toggleInspector],
  );

  return <PageTopbarTriggers items={triggers} />;
}
