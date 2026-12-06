"use client";

import React, { useMemo } from "react";
import { EmptyState } from "@/core/ui/empty-state";
import type { InspectorPayload, TopbarTriggerItem } from "@/core/ui/inspector";
import { formatShortDate } from "@/lib/utils/date";
import type { MilestoneView } from "../../../domain/milestone";
import { AlertsInspectorBody, type AlertItem } from "../topbar-triggers";
import {
  AdvisorInspectorBody,
  TopicInspectorBody,
  type ThesisInspectorProps,
} from "./inspectors";

type ToggleInspector = (payload: InspectorPayload) => void;

export function useTopicInspector(
  toggleInspector: ToggleInspector,
  props: ThesisInspectorProps & { thesisTitle: string },
) {
  const { thesisTitle } = props;
  return useMemo(
    () => () =>
      toggleInspector({
        id: "topic",
        title: thesisTitle,
        subtitle: "Topic details",
        body: <TopicInspectorBody {...props} />,
      }),
    [toggleInspector, thesisTitle, props],
  );
}

function buildStudentAlerts(milestones: MilestoneView[]): AlertItem[] {
  return milestones
    .filter((m) => m.state === "PENDING")
    .slice(0, 3)
    .map((m) => ({
      id: `ms-${m.id}`,
      icon: "calendar-line",
      title: m.title,
      text: `Due ${formatShortDate(m.dueAt)}`,
      time: formatShortDate(m.dueAt),
    }));
}

export function useThesisTriggers(
  toggleInspector: ToggleInspector,
  props: ThesisInspectorProps & { milestones: MilestoneView[] },
) {
  const { advisorName, milestones } = props;
  const alerts = useMemo(() => buildStudentAlerts(milestones), [milestones]);

  return useMemo<TopbarTriggerItem[]>(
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
            body:
              alerts.length > 0 ? (
                <AlertsInspectorBody items={alerts} />
              ) : (
                <EmptyState
                  title="No alerts right now"
                  text="New messages, feedback, and proposal updates appear here."
                />
              ),
          }),
      },
      {
        id: "advisor",
        label: "Advisor",
        icon: "user-3-line",
        onSelect: () =>
          toggleInspector({
            id: "advisor",
            title: advisorName,
            subtitle: "Thesis advisor",
            body: <AdvisorInspectorBody {...props} />,
          }),
      },
    ],
    [toggleInspector, advisorName, alerts, props],
  );
}
