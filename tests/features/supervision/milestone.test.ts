import { describe, expect, it } from "vitest";
import { MilestoneState } from "@prisma/client";
import {
  classifyMilestoneUrgency,
  createMilestoneSchema,
  daysUntilDue,
  isWithinReminderWindow,
} from "@/features/supervision/domain/milestone";

describe("milestone domain rules", () => {
  const now = new Date("2026-05-10T12:00:00.000Z");

  it("classifies completed, overdue, due-soon, and upcoming milestones", () => {
    expect(
      classifyMilestoneUrgency(
        "2026-05-01T00:00:00.000Z",
        MilestoneState.COMPLETED,
        now,
      ),
    ).toBe("completed");
    expect(
      classifyMilestoneUrgency(
        "2026-05-05T00:00:00.000Z",
        MilestoneState.PENDING,
        now,
      ),
    ).toBe("overdue");
    expect(
      classifyMilestoneUrgency(
        "2026-05-12T12:00:00.000Z",
        MilestoneState.PENDING,
        now,
      ),
    ).toBe("due-soon");
    expect(
      classifyMilestoneUrgency(
        "2026-05-25T12:00:00.000Z",
        MilestoneState.PENDING,
        now,
      ),
    ).toBe("upcoming");
  });

  it("checks reminder window eligibility", () => {
    expect(daysUntilDue("2026-05-13T12:00:00.000Z", now)).toBe(3);
    expect(
      isWithinReminderWindow(
        "2026-05-13T12:00:00.000Z",
        MilestoneState.PENDING,
        now,
        7,
      ),
    ).toBe(true);
    expect(
      isWithinReminderWindow(
        "2026-05-25T12:00:00.000Z",
        MilestoneState.PENDING,
        now,
        7,
      ),
    ).toBe(false);
    expect(
      isWithinReminderWindow(
        "2026-05-11T12:00:00.000Z",
        MilestoneState.COMPLETED,
        now,
        7,
      ),
    ).toBe(false);
  });

  it("validates milestone creation inputs", () => {
    expect(
      createMilestoneSchema.safeParse({
        thesisId: "thesis_1",
        title: "Chapter 1 Draft",
        dueAt: "2026-06-01",
      }).success,
    ).toBe(true);
    expect(
      createMilestoneSchema.safeParse({
        thesisId: "thesis_1",
        title: "Ch",
        dueAt: "not-a-date",
      }).success,
    ).toBe(false);
  });
});
