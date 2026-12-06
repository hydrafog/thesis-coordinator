import React from "react";
import { createHash } from "node:crypto";

export interface AssignmentPdfInput {
  thesisId: string;
  studentName: string;
  studentEmail: string;
  studyGroup: string;
  coordinatorName: string;
  thesisTitle: string;
  objectives: string;
  approvedAt: Date;
  revision: number;
}

export interface GeneratedAssignmentPdf {
  buffer: Buffer;
  checksum: string;
  pdfKey: string;
  fileName: string;
}

function escapePdfText(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [""];
  }
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

type PdfLine = { text: string; size: number; gap: number };

function renderContentStream(lines: PdfLine[]): string {
  const streamCommands: string[] = ["BT"];
  let cursorY = 760;

  for (const entry of lines) {
    if (cursorY < 60) {
      break;
    }
    if (entry.text.length > 0) {
      streamCommands.push(`/F1 ${entry.size} Tf`);
      streamCommands.push(
        `1 0 0 1 56 ${cursorY} Tm (${escapePdfText(entry.text)}) Tj`,
      );
    }
    cursorY -= entry.gap;
  }
  streamCommands.push("ET");

  return `${streamCommands.join("\n")}\n`;
}

export class AssignmentPdfBuilder {
  private readonly lines: PdfLine[] = [];

  addHeader(title: string, subtitle: string): this {
    this.lines.push({ text: title, size: 16, gap: 22 });
    this.lines.push({ text: subtitle, size: 11, gap: 24 });
    return this;
  }

  addField(label: string, value: string): this {
    const wrapped = wrapLines(`${label}: ${value}`, 78);
    wrapped.forEach((line, index) => {
      this.lines.push({
        text: line,
        size: 11,
        gap: index === wrapped.length - 1 ? 18 : 14,
      });
    });
    return this;
  }

  addSection(heading: string, body: string): this {
    this.lines.push({ text: heading, size: 13, gap: 18 });
    for (const line of wrapLines(body, 78)) {
      this.lines.push({ text: line, size: 10, gap: 14 });
    }
    this.lines.push({ text: "", size: 10, gap: 10 });
    return this;
  }

  addSignatureBlock(coordinatorName: string, approvedAt: Date): this {
    this.lines.push({ text: "Official Approval", size: 13, gap: 18 });
    this.lines.push({
      text: `Approved by: ${coordinatorName}`,
      size: 11,
      gap: 16,
    });
    this.lines.push({
      text: `Approval timestamp (UTC): ${approvedAt.toISOString()}`,
      size: 10,
      gap: 16,
    });
    this.lines.push({
      text: "Status: SIGNED ASSIGNMENT RECORD",
      size: 10,
      gap: 16,
    });
    return this;
  }

  build(): Buffer {
    const streamBody = renderContentStream(this.lines);
    const objects = [
      "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
      "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
      "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
      `5 0 obj\n<< /Length ${Buffer.byteLength(streamBody, "utf8")} >>\nstream\n${streamBody}endstream\nendobj\n`,
    ];

    const chunks: string[] = ["%PDF-1.4\n"];
    const offsets: number[] = [0];
    let currentLength = Buffer.byteLength(chunks[0] ?? "", "utf8");

    for (const object of objects) {
      offsets.push(currentLength);
      chunks.push(object);
      currentLength += Buffer.byteLength(object, "utf8");
    }

    const xrefOffset = currentLength;
    const xrefLines = [
      `xref\n0 ${objects.length + 1}\n`,
      "0000000000 65535 f \n",
      ...offsets
        .slice(1)
        .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`),
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`,
      `startxref\n${xrefOffset}\n%%EOF\n`,
    ];
    chunks.push(...xrefLines);

    return Buffer.from(chunks.join(""), "utf8");
  }
}

export function generateAssignmentPdf(
  input: AssignmentPdfInput,
): GeneratedAssignmentPdf {
  const buffer = new AssignmentPdfBuilder()
    .addHeader(
      "BACHELOR THESIS ASSIGNMENT RECORD",
      "Faculty of Computer Science - Thesis Coordination System",
    )
    .addField("Thesis ID", input.thesisId)
    .addField("Student", `${input.studentName} (${input.studentEmail})`)
    .addField("Study Group", input.studyGroup)
    .addField("Supervisor", input.coordinatorName)
    .addField("Proposal Revision", `#${input.revision}`)
    .addField("Thesis Title", input.thesisTitle)
    .addSection(
      "Approved Objectives",
      input.objectives || "Per approved bachelor thesis proposal.",
    )
    .addSignatureBlock(input.coordinatorName, input.approvedAt)
    .build();

  const checksum = createHash("sha256").update(buffer).digest("hex");
  const safeSlug = input.studentName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fileName = `thesis-assignment-${safeSlug || "student"}.pdf`;
  const pdfKey = `assignments/${input.thesisId}-${checksum.slice(0, 10)}.pdf`;

  return { buffer, checksum, pdfKey, fileName };
}

export function AssignmentDocument({
  data,
  checksum,
}: {
  data: AssignmentPdfInput;
  checksum: string;
}) {
  return (
    <article className="card">
      <div className="split">
        <div>
          <h2 className="card__title">Bachelor Thesis Assignment Record</h2>
          <p className="muted">
            Signed approval confirmation for supervision and defense dossier.
          </p>
        </div>
        <span className="badge" data-tone="success">
          SIGNED
        </span>
      </div>
      <dl className="kv">
        <div className="kv__row">
          <dt className="kv__key">Student</dt>
          <dd className="kv__value">
            {data.studentName} ({data.studyGroup})
          </dd>
        </div>
        <div className="kv__row">
          <dt className="kv__key">Supervisor</dt>
          <dd className="kv__value">{data.coordinatorName}</dd>
        </div>
        <div className="kv__row">
          <dt className="kv__key">Thesis title</dt>
          <dd className="kv__value">{data.thesisTitle}</dd>
        </div>
        <div className="kv__row">
          <dt className="kv__key">Approved at</dt>
          <dd className="kv__value">{data.approvedAt.toISOString()}</dd>
        </div>
        <div className="kv__row">
          <dt className="kv__key">SHA-256</dt>
          <dd className="kv__value num">{checksum.slice(0, 16)}</dd>
        </div>
      </dl>
    </article>
  );
}
