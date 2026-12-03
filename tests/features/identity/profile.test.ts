import { describe, expect, it } from "vitest";
import {
  assertQuotaCoversAccepted,
  computeRemainingCapacity,
  coordinatorProfileSchema,
  parseResearchAreas,
  studentProfileSchema,
} from "@/features/identity/domain/profile";

describe("identity profile validation", () => {
  it("validates student study group profiles", () => {
    const valid = studentProfileSchema.safeParse({
      name: "Elena Popescu",
      studyGroup: "341C1",
    });
    expect(valid.success).toBe(true);

    const invalid = studentProfileSchema.safeParse({
      name: "E",
      studyGroup: "",
    });
    expect(invalid.success).toBe(false);
  });

  it("enforces coordinator quota between 5 and 7", () => {
    expect(
      coordinatorProfileSchema.safeParse({
        name: "Dr. Radu Ionescu",
        researchAreas: "Distributed Systems, Cloud Security",
        quota: 6,
      }).success,
    ).toBe(true);

    expect(
      coordinatorProfileSchema.safeParse({
        name: "Dr. Radu Ionescu",
        researchAreas: "Distributed Systems",
        quota: 4,
      }).success,
    ).toBe(false);

    expect(
      coordinatorProfileSchema.safeParse({
        name: "Dr. Radu Ionescu",
        researchAreas: "Distributed Systems",
        quota: 8,
      }).success,
    ).toBe(false);
  });

  it("prevents lowering quota below accepted student count", () => {
    expect(() => assertQuotaCoversAccepted(6, 6)).not.toThrow();
    expect(() => assertQuotaCoversAccepted(5, 6)).toThrow();
    expect(computeRemainingCapacity(7, 5)).toBe(2);
    expect(computeRemainingCapacity(5, 6)).toBe(0);
    expect(parseResearchAreas("AI, Distributed Systems,  ")).toEqual([
      "AI",
      "Distributed Systems",
    ]);
  });
});
