import { describe, expect, it } from "vitest";
import { UserRole } from "@prisma/client";
import {
  canAccessPath,
  defaultHomePathForRoles,
  isAllowedUniversityEmail,
} from "@/core/auth/domain";

describe("auth domain rules", () => {
  it("accepts configured university domains and subdomains", () => {
    const allowed = ["univ.edu", "student.univ.edu"];
    expect(isAllowedUniversityEmail("ada@univ.edu", allowed)).toBe(true);
    expect(isAllowedUniversityEmail("bob@student.univ.edu", allowed)).toBe(
      true,
    );
    expect(isAllowedUniversityEmail("carol@cs.univ.edu", allowed)).toBe(true);
    expect(isAllowedUniversityEmail("evil@gmail.com", allowed)).toBe(false);
    expect(isAllowedUniversityEmail("spoof@notuniv.edu", allowed)).toBe(false);
  });

  it("maps roles to their consolidated default home route", () => {
    expect(defaultHomePathForRoles([UserRole.ADMINISTRATOR])).toBe("/accounts");
    expect(defaultHomePathForRoles([UserRole.SECRETARY])).toBe("/accounts");
    expect(defaultHomePathForRoles([UserRole.COORDINATOR])).toBe("/overview");
    expect(defaultHomePathForRoles([UserRole.STUDENT])).toBe("/supervision");
    expect(defaultHomePathForRoles([UserRole.COMMITTEE_PRESIDENT])).toBe(
      "/coordinator/schedule?tab=grading",
    );
    expect(
      defaultHomePathForRoles([
        UserRole.COMMITTEE_PRESIDENT,
        UserRole.COORDINATOR,
      ]),
    ).toBe("/coordinator/schedule?tab=grading");
  });

  it("enforces role-based access across consolidated routes", () => {
    expect(canAccessPath("/accounts", [UserRole.STUDENT])).toBe(false);
    expect(canAccessPath("/accounts", [UserRole.ADMINISTRATOR])).toBe(true);
    expect(canAccessPath("/students", [UserRole.STUDENT])).toBe(false);
    expect(canAccessPath("/students", [UserRole.COORDINATOR])).toBe(true);
    expect(canAccessPath("/supervision", [UserRole.STUDENT])).toBe(true);
    expect(canAccessPath("/proposals", [UserRole.STUDENT])).toBe(true);
    expect(canAccessPath("/defense", [UserRole.STUDENT])).toBe(true);
    expect(
      canAccessPath("/coordinator/schedule", [UserRole.COMMITTEE_MEMBER]),
    ).toBe(true);
    expect(canAccessPath("/coordinator/schedule", [UserRole.STUDENT])).toBe(
      false,
    );
  });
});
