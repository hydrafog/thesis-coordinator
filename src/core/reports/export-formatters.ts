import { SimplePdfBuilder } from "@/core/pdf/simple-pdf";

export interface ScheduleExportRow {
  date: string;
  startTime: string;
  endTime: string;
  room: string;
  committeeName: string;
  studentName: string;
  studentEmail: string;
  thesisTitle: string;
  supervisorName: string;
  status: string;
}

export interface GradeExportRow {
  date: string;
  committeeName: string;
  studentName: string;
  studentEmail: string;
  thesisTitle: string;
  finalAverage: number | null;
  gradingState: string;
  minutesStatus: string;
}

export function escapeCsvCell(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (
    str.includes(",") ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r")
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsvLine(cells: Array<string | number | null | undefined>): string {
  return cells.map(escapeCsvCell).join(",");
}

function sortScheduleRows(rows: ScheduleExportRow[]): ScheduleExportRow[] {
  return [...rows].sort((a, b) => {
    const byCommittee = a.committeeName.localeCompare(b.committeeName);
    if (byCommittee !== 0) return byCommittee;
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    return a.startTime.localeCompare(b.startTime);
  });
}

function sortGradeRows(rows: GradeExportRow[]): GradeExportRow[] {
  return [...rows].sort((a, b) => {
    const byCommittee = a.committeeName.localeCompare(b.committeeName);
    if (byCommittee !== 0) return byCommittee;
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    return a.studentName.localeCompare(b.studentName);
  });
}

export function formatScheduleCsv(rows: ScheduleExportRow[]): string {
  const header = toCsvLine([
    "Committee",
    "Date",
    "Start Time",
    "End Time",
    "Room",
    "Student",
    "Student Email",
    "Thesis Title",
    "Supervisor",
    "Status",
  ]);

  const sorted = sortScheduleRows(rows);
  const lines = sorted.map((row) =>
    toCsvLine([
      row.committeeName,
      row.date,
      row.startTime,
      row.endTime,
      row.room,
      row.studentName,
      row.studentEmail,
      row.thesisTitle,
      row.supervisorName,
      row.status,
    ]),
  );

  return [header, ...lines].join("\r\n");
}

export function formatSchedulePdf(
  rows: ScheduleExportRow[],
  generatedAt: Date = new Date(),
): Buffer {
  const pdf = new SimplePdfBuilder();
  pdf.addHeader(
    "Institutional Defense Schedule",
    `Generated on ${generatedAt.toISOString().slice(0, 10)} (${rows.length} ${rows.length === 1 ? "slot" : "slots"})`,
  );

  const sorted = sortScheduleRows(rows);
  if (sorted.length === 0) {
    pdf.addSpacer(8);
    pdf.addLine("No defense slots are currently scheduled.");
    return pdf.build();
  }

  let currentGroupKey = "";
  for (const row of sorted) {
    const groupKey = `${row.committeeName} | ${row.date}`;
    if (groupKey !== currentGroupKey) {
      currentGroupKey = groupKey;
      pdf.addHeading(`${row.committeeName} — ${row.date}`);
    }
    pdf.addLine(
      `${row.startTime}-${row.endTime} | Room ${row.room} | ${row.studentName} (${row.status})`,
      10,
      13,
    );
    pdf.addLine(
      `  Thesis: ${row.thesisTitle} | Supervisor: ${row.supervisorName}`,
      9,
      15,
    );
  }

  return pdf.build();
}

export function formatGradesCsv(rows: GradeExportRow[]): string {
  const header = toCsvLine([
    "Committee",
    "Date",
    "Student",
    "Student Email",
    "Thesis Title",
    "Final Grade",
    "Grading State",
    "Minutes Status",
  ]);

  const sorted = sortGradeRows(rows);
  const lines = sorted.map((row) =>
    toCsvLine([
      row.committeeName,
      row.date,
      row.studentName,
      row.studentEmail,
      row.thesisTitle,
      row.finalAverage !== null ? row.finalAverage.toFixed(2) : "Pending",
      row.gradingState,
      row.minutesStatus,
    ]),
  );

  return [header, ...lines].join("\r\n");
}

export function formatGradesPdf(
  rows: GradeExportRow[],
  generatedAt: Date = new Date(),
): Buffer {
  const pdf = new SimplePdfBuilder();
  pdf.addHeader(
    "Institutional Final Grades Sheet",
    `Generated on ${generatedAt.toISOString().slice(0, 10)} (${rows.length} ${rows.length === 1 ? "candidate" : "candidates"})`,
  );

  const sorted = sortGradeRows(rows);
  if (sorted.length === 0) {
    pdf.addSpacer(8);
    pdf.addLine("No defense grading records are available yet.");
    return pdf.build();
  }

  let currentGroupKey = "";
  for (const row of sorted) {
    const groupKey = `${row.committeeName} | ${row.date}`;
    if (groupKey !== currentGroupKey) {
      currentGroupKey = groupKey;
      pdf.addHeading(`${row.committeeName} — ${row.date}`);
    }
    const gradeText =
      row.finalAverage !== null ? row.finalAverage.toFixed(2) : "Pending";
    pdf.addLine(
      `${row.studentName} | Final Grade: ${gradeText} | Session: ${row.gradingState} | Minutes: ${row.minutesStatus}`,
      10,
      13,
    );
    pdf.addLine(`  Thesis: ${row.thesisTitle}`, 9, 15);
  }

  return pdf.build();
}
