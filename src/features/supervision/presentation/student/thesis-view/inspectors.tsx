"use client";

import Link from "next/link";
import { EmptyState } from "@/core/ui/empty-state";
import { FileIcon, Icon } from "@/core/ui/icon";
import { Person } from "@/core/ui/person";
import { StatusBadge } from "@/core/ui/status-badge";
import type { SubmissionView } from "@/features/submissions/service/submission-view";

export interface ThesisInspectorProps {
  description: string;
  objectives?: string | null;
  technologies?: string | null;
  advisorName: string;
  advisorResearch?: string | null;
  advisorUsed: number;
  advisorQuota: number;
  assignmentDownloadUrl?: string | null;
  submissions: SubmissionView[];
}

function AssignmentPdfLink({ url }: { url?: string | null }) {
  if (!url) return null;
  return (
    <a className="btn btn--tonal btn--sm" href={url}>
      <Icon name="download-2-line" small />
      <span>Signed topic approval (PDF)</span>
    </a>
  );
}

export function AdvisorInspectorBody(props: ThesisInspectorProps) {
  return (
    <>
      <Person
        name={props.advisorName}
        sub={props.advisorResearch ?? "Thesis advisor"}
        size="lg"
      />
      <div className="kv">
        <div className="kv__row">
          <span className="kv__key">Current load</span>
          <span className="kv__value mono">
            {props.advisorUsed} of {props.advisorQuota} students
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

export function TopicInspectorBody(props: ThesisInspectorProps) {
  return (
    <>
      <div className="split">
        <StatusBadge status="approved" />
        <span className="mono muted">{props.advisorName}</span>
      </div>
      <div className="kv">
        <div className="kv__row">
          <span className="kv__key">Description</span>
          <p className="kv__value kv__value--prose">{props.description}</p>
        </div>
        {props.objectives ? (
          <div className="kv__row">
            <span className="kv__key">Objectives</span>
            <p className="kv__value kv__value--prose">{props.objectives}</p>
          </div>
        ) : null}
        {props.technologies ? (
          <div className="kv__row">
            <span className="kv__key">Tools or methods</span>
            <span className="kv__value mono">{props.technologies}</span>
          </div>
        ) : null}
      </div>
      <AssignmentPdfLink url={props.assignmentDownloadUrl} />
    </>
  );
}

export function FilesInspectorBody({
  submissions,
  assignmentDownloadUrl,
}: Pick<ThesisInspectorProps, "submissions" | "assignmentDownloadUrl">) {
  const files = submissions.flatMap((s) =>
    s.versions.map((v) => ({ ...v, submissionTitle: s.title })),
  );

  return (
    <>
      <AssignmentPdfLink url={assignmentDownloadUrl} />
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
