import { describe, expect, it } from "vitest";
import { generateDefenseMinutesDocument } from "@/core/pdf/minutes";

describe("generateDefenseMinutesDocument", () => {
  it("generates a valid PDF-1.4 document using actual study group and room", async () => {
    const result = await generateDefenseMinutesDocument({
      gradingSessionId: "session-1",
      studentName: "Elena Popescu",
      studyGroup: "341C2",
      thesisTitle: "Distributed Scheduling for Edge Clusters",
      coordinatorName: "Dr. Radu Ionescu",
      committeeName: "Committee A",
      defenseDate: new Date("2026-07-04T09:00:00.000Z"),
      room: "EC105",
      scores: [
        {
          memberName: "Prof. Mihai Georgescu",
          role: "PRESIDENT",
          criterion: "Overall",
          score: 9.5,
          weight: 1,
        },
        {
          memberName: "Dr. Ana Dumitru",
          role: "MEMBER",
          criterion: "Overall",
          score: 9.0,
          weight: 1,
        },
      ],
      finalAverage: 9.25,
    });

    const text = result.buffer.toString("utf8");
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text).toContain("%%EOF");
    expect(text).toContain("Elena Popescu");
    expect(text).toContain("341C2");
    expect(text).toContain("EC105");
    expect(text).toContain("9.25 / 10.00");
    expect(result.checksum).toMatch(/^[a-f0-9]{64}$/);
    expect(result.pdfKey).toMatch(
      /^minutes\/defense-minutes-elena-popescu-[a-f0-9]{8}\.pdf$/,
    );
  });
});
