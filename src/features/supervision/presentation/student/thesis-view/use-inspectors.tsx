"use client";

import { useMemo } from "react";
import type { InspectorPayload, TopbarTriggerItem } from "@/core/ui/inspector";
import {
  AdvisorInspectorBody,
  FilesInspectorBody,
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

export function useThesisTriggers(
  toggleInspector: ToggleInspector,
  props: ThesisInspectorProps,
) {
  const { advisorName, submissions } = props;
  return useMemo<TopbarTriggerItem[]>(
    () => [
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
      {
        id: "files",
        label: "Files",
        icon: "folder-2-line",
        onSelect: () =>
          toggleInspector({
            id: "files",
            title: "Uploaded files",
            subtitle: "PDF or ZIP up to 50 MB",
            body: (
              <FilesInspectorBody
                submissions={submissions}
                assignmentDownloadUrl={props.assignmentDownloadUrl}
              />
            ),
          }),
      },
    ],
    [toggleInspector, advisorName, submissions, props],
  );
}
