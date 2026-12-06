"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Button } from "@/core/ui/button";
import { EmptyState } from "@/core/ui/empty-state";
import { FileIcon, Icon } from "@/core/ui/icon";
import {
  PageTopbarTriggers,
  useInspector,
  type TopbarTriggerItem,
} from "@/core/ui/inspector";
import { Person } from "@/core/ui/person";
import { BrailleBar } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import type { SubmissionView } from "@/features/submissions/service/submission-view";
import type { MilestoneView } from "../domain/milestone";
import { MilestoneList } from "./milestone-list";

export interface StudentThesisViewProps {
  thesisTitle: string;
  description: string;
  objectives?: string | null;
  technologies?: string | null;
  advisorName: string;
  advisorResearch?: string | null;
  advisorUsed: number;
  advisorQuota: number;
  assignmentDownloadUrl?: string | null;
  milestones: MilestoneView[];
  submissions: SubmissionView[];
  draftsSection: React.ReactNode;
}

function AdvisorInspectorBody({
  advisorName,
  advisorResearch,
  advisorUsed,
  advisorQuota,
}: {
  advisorName: string;
  advisorResearch?: string | null;
  advisorUsed: number;
  advisorQuota: number;
}) {
  return (
    <>
      <Person
        name={advisorName}
        sub={advisorResearch ?? "Thesis advisor"}
        size="lg"
      />
      <div className="kv">
        <div className="kv__row">
          <span className="kv__key">Current load</span>
          <span className="kv__value mono">
            {advisorUsed} of {advisorQuota} students
          </span>
        </div>
      </div>
      <div className="cluster">
        <Link className="btn btn--primary btn--sm" href="/messages">
          <Icon name="chat-1-line" small />
          <span>Open messages</span>
        </Link>
        <Link className="btn btn--sm" href="/proposals">
          Browse advisors
        </Link>
      </div>
    </>
  );
}

function TopicInspectorBody({
  description,
  objectives,
  technologies,
  advisorName,
  assignmentDownloadUrl,
}: {
  description: string;
  objectives?: string | null;
  technologies?: string | null;
  advisorName: string;
  assignmentDownloadUrl?: string | null;
}) {
  return (
    <>
      <div className="split">
        <StatusBadge status="approved" />
        <span className="mono muted">{advisorName}</span>
      </div>
      <div className="kv">
        <div className="kv__row">
          <span className="kv__key">Description</span>
          <p className="kv__value kv__value--prose">{description}</p>
        </div>
        {objectives ? (
          <div className="kv__row">
            <span className="kv__key">Objectives</span>
            <p className="kv__value kv__value--prose">{objectives}</p>
          </div>
        ) : null}
        {technologies ? (
          <div className="kv__row">
            <span className="kv__key">Tools or methods</span>
            <span className="kv__value mono">{technologies}</span>
          </div>
        ) : null}
      </div>
      {assignmentDownloadUrl ? (
        <a className="btn btn--tonal btn--sm" href={assignmentDownloadUrl}>
          <Icon name="download-2-line" small />
          <span>Signed topic approval (PDF)</span>
        </a>
      ) : null}
    </>
  );
}

function FilesInspectorBody({
  submissions,
  assignmentDownloadUrl,
}: {
  submissions: SubmissionView[];
  assignmentDownloadUrl?: string | null;
}) {
  const files = submissions.flatMap((s) =>
    s.versions.map((v) => ({ ...v, submissionTitle: s.title })),
  );

  return (
    <>
      {assignmentDownloadUrl ? (
        <a className="btn btn--tonal btn--sm" href={assignmentDownloadUrl}>
          <Icon name="download-2-line" small />
          <span>Signed topic approval (PDF)</span>
        </a>
      ) : null}
      {files.length === 0 ? (
        <EmptyState
          title="No files uploaded yet"
          text="Upload a thesis draft (PDF or ZIP up to 50 MB) to share it with your advisor."
        />
      ) : (
        <div className="resource-list">
          {files.map((file) => (
            <div key={file.id} className="resource-row">
              <div className="resource-row__top">
                <div className="resource-row__info">
                  <FileIcon fileName={file.fileName} small />
                  <span className="resource-row__name" title={file.fileName}>
                    {file.fileName}
                  </span>
                </div>
                <a className="btn btn--ghost btn--sm" href={file.downloadUrl}>
                  <Icon name="download-2-line" small />
                  <span>Download</span>
                </a>
              </div>
              <div className="meta-pills">
                <span className="meta-pill">v{file.version}</span>
                <span className="meta-pill">{file.submissionTitle}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function StudentThesisView({
  thesisTitle,
  description,
  objectives,
  technologies,
  advisorName,
  advisorResearch,
  advisorUsed,
  advisorQuota,
  assignmentDownloadUrl,
  milestones,
  submissions,
  draftsSection,
}: StudentThesisViewProps) {
  const { toggleInspector } = useInspector();
  const completedCount = milestones.filter(
    (m) => m.state === "COMPLETED",
  ).length;
  const pct =
    milestones.length > 0
      ? Math.round((completedCount / milestones.length) * 100)
      : 0;

  const openTopic = useMemo(
    () => () =>
      toggleInspector({
        id: "topic",
        title: thesisTitle,
        subtitle: "Topic details",
        body: (
          <TopicInspectorBody
            description={description}
            objectives={objectives}
            technologies={technologies}
            advisorName={advisorName}
            assignmentDownloadUrl={assignmentDownloadUrl}
          />
        ),
      }),
    [
      toggleInspector,
      thesisTitle,
      description,
      objectives,
      technologies,
      advisorName,
      assignmentDownloadUrl,
    ],
  );

  const triggers = useMemo<TopbarTriggerItem[]>(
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
            body: (
              <AdvisorInspectorBody
                advisorName={advisorName}
                advisorResearch={advisorResearch}
                advisorUsed={advisorUsed}
                advisorQuota={advisorQuota}
              />
            ),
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
                assignmentDownloadUrl={assignmentDownloadUrl}
              />
            ),
          }),
      },
    ],
    [
      toggleInspector,
      advisorName,
      advisorResearch,
      advisorUsed,
      advisorQuota,
      submissions,
      assignmentDownloadUrl,
    ],
  );

  return (
    <main className="stack" id="main">
      <PageTopbarTriggers items={triggers} />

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
            <Button size="sm" onClick={openTopic}>
              Topic details
            </Button>
          </div>
        </div>

        {milestones.length > 0 ? (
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
        ) : null}

        <MilestoneList milestones={milestones} canToggle variant="tree" />
      </article>

      {draftsSection}
    </main>
  );
}
