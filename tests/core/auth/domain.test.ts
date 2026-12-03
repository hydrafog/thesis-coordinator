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

  it("maps roles to their default home route", () => {
    expect(defaultHomePathForRoles([UserRole.ADMINISTRATOR])).toBe("/accounts");
    expect(defaultHomePathForRoles([UserRole.SECRETARY])).toBe("/accounts");
    expect(defaultHomePathForRoles([UserRole.COORDINATOR])).toBe("/overview");
    expect(defaultHomePathForRoles([UserRole.STUDENT])).toBe("/overview");
    expect(defaultHomePathForRoles([UserRole.COMMITTEE_PRESIDENT])).toBe(
      "/gradebook",
    );
  });

  it("enforces role-based route access", () => {
    expect(canAccessPath("/accounts", [UserRole.STUDENT])).toBe(false);
    expect(canAccessPath("/accounts", [UserRole.ADMINISTRATOR])).toBe(true);
    expect(canAccessPath("/students", [UserRole.STUDENT])).toBe(false);
    expect(canAccessPath("/students", [UserRole.COORDINATOR])).toBe(true);
    expect(canAccessPath("/proposals", [UserRole.STUDENT])).toBe(true);
    expect(canAccessPath("/gradebook", [UserRole.COMMITTEE_MEMBER])).toBe(true);
    expect(canAccessPath("/gradebook", [UserRole.STUDENT])).toBe(false);
  });
});
