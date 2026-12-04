import { describe, expect, it } from "vitest";
import {
  escapeCsvCell,
  formatGradesCsv,
  formatGradesPdf,
  formatScheduleCsv,
  formatSchedulePdf,
  type GradeExportRow,
  type ScheduleExportRow,
} from "../../../src/core/reports/export-formatters";

describe("Institutional report export formatters", () => {
  it("escapes CSV cells with commas, quotes, newlines, and null values", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
    expect(escapeCsvCell("Simple text")).toBe("Simple text");
    expect(escapeCsvCell("Hello, World")).toBe('"Hello, World"');
    expect(escapeCsvCell('Said "Approved"')).toBe('"Said ""Approved"""');
    expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
  });

  it("formats defense schedule CSV grouped by committee and date with escaping", () => {
    const rows: ScheduleExportRow[] = [
      {
        date: "2026-07-02",
        startTime: "10:00",
        endTime: "10:20",
        room: "B204",
        committeeName: "Committee B",
        studentName: "Ion Popescu",
        studentEmail: "ion@uni.edu",
        thesisTitle: 'AI, "Vision" & Robotics',
        supervisorName: "Prof. Ana",
        status: "SCHEDULED",
      },
      {
        date: "2026-07-01",
        startTime: "09:00",
        endTime: "09:20",
        room: "A101",
        committeeName: "Committee A",
        studentName: "Maria Ionescu",
        studentEmail: "maria@uni.edu",
        thesisTitle: "Distributed Ledgers",
        supervisorName: "Prof. Dan",
        status: "COMPLETED",
      },
    ];

    const csv = formatScheduleCsv(rows);
    const lines = csv.split("\r\n");

    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(
      "Committee,Date,Start Time,End Time,Room,Student,Student Email,Thesis Title,Supervisor,Status",
    );
    expect(lines[1]).toContain("Committee A,2026-07-01,09:00,09:20,A101");
    expect(lines[2]).toContain('"AI, ""Vision"" & Robotics"');
  });

  it("formats defense schedule PDF starting with %PDF-1.4", () => {
    const rows: ScheduleExportRow[] = [
      {
        date: "2026-07-01",
        startTime: "09:00",
        endTime: "09:20",
        room: "A101",
        committeeName: "Committee A",
        studentName: "Maria Ionescu",
        studentEmail: "maria@uni.edu",
        thesisTitle: "Distributed Ledgers",
        supervisorName: "Prof. Dan",
        status: "SCHEDULED",
      },
    ];

    const pdf = formatSchedulePdf(rows, new Date("2026-06-25T12:00:00Z"));
    const text = pdf.toString("utf8");

    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(text).toContain("Institutional Defense Schedule");
    expect(text).toContain("Committee A");
  });

  it("formats final grades CSV and PDF accurately", () => {
    const rows: GradeExportRow[] = [
      {
        date: "2026-07-01",
        committeeName: "Committee A",
        studentName: "Maria Ionescu",
        studentEmail: "maria@uni.edu",
        thesisTitle: "Distributed Ledgers",
        finalAverage: 9.75,
        gradingState: "CLOSED",
        minutesStatus: "FINALIZED",
      },
      {
        date: "2026-07-01",
        committeeName: "Committee A",
        studentName: "Alex Radu",
        studentEmail: "alex@uni.edu",
        thesisTitle: "Neural Compilers, v2",
        finalAverage: null,
        gradingState: "OPEN",
        minutesStatus: "NONE",
      },
    ];

    const csv = formatGradesCsv(rows);
    expect(csv).toContain(
      "Committee,Date,Student,Student Email,Thesis Title,Final Grade,Grading State,Minutes Status",
    );
    expect(csv).toContain("9.75,CLOSED,FINALIZED");
    expect(csv).toContain('"Neural Compilers, v2",Pending,OPEN,NONE');

    const pdf = formatGradesPdf(rows, new Date("2026-06-25T12:00:00Z"));
    const pdfText = pdf.toString("utf8");
    expect(pdfText.startsWith("%PDF-1.4\n")).toBe(true);
    expect(pdfText.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdfText).toContain("Institutional Final Grades Sheet");
    expect(pdfText).toContain("9.75");

    const emptyPdf = formatGradesPdf([], new Date("2026-06-25T12:00:00Z"));
    expect(emptyPdf.toString("utf8").startsWith("%PDF-1.4\n")).toBe(true);
  });
});
