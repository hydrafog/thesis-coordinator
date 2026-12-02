import { describe, expect, it } from "vitest";
import {
  AssignmentPdfBuilder,
  generateAssignmentPdf,
} from "@/core/pdf/assignment";

describe("assignment PDF builder", () => {
  it("produces valid PDF-1.4 bytes with deterministic checksum", () => {
    const input = {
      thesisId: "thesis_123",
      studentName: "Elena Popescu",
      studentEmail: "student@student.univ.edu",
      studyGroup: "341C1",
      coordinatorName: "Dr. Radu Ionescu",
      thesisTitle: "Deterministic Consensus for Edge Clusters",
      objectives:
        "Design, implement, and benchmark Raft-based state replication.",
      approvedAt: new Date("2026-04-01T10:00:00.000Z"),
      revision: 1,
    };

    const first = generateAssignmentPdf(input);
    const second = generateAssignmentPdf(input);

    expect(first.buffer.subarray(0, 8).toString("utf8")).toBe("%PDF-1.4");
    expect(first.buffer.toString("utf8")).toContain("%%EOF");
    expect(first.buffer.toString("utf8")).toContain("Elena Popescu");
    expect(first.buffer.toString("utf8")).toContain("Dr. Radu Ionescu");
    expect(first.checksum).toBe(second.checksum);
    expect(first.pdfKey).toMatch(/^assignments\/thesis_123-[0-9a-f]{10}\.pdf$/);
  });

  it("escapes parentheses in PDF text streams", () => {
    const buffer = new AssignmentPdfBuilder()
      .addHeader("Header (Test)", "Sub")
      .addField("Title", "Analysis (v2)")
      .build();
    const raw = buffer.toString("utf8");
    expect(raw).toContain("Header \\(Test\\)");
    expect(raw).toContain("Title: Analysis \\(v2\\)");
  });
});
