import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThesisStatus, UserRole } from "@prisma/client";

vi.mock("@/core/db/prisma", () => ({
  prisma: {
    thesis: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    conversation: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    milestone: {
      create: vi.fn(),
    },
  },
}));

import { prisma } from "@/core/db/prisma";
import { conversationRepository } from "@/features/messaging/data/conversation-repository";
import { findSupervisedTheses } from "@/features/review/service/review-service/queries";
import { submissionRepository } from "@/features/submissions/data/submission-repository";
import { createMilestoneRecord } from "@/features/supervision/data/milestone-repository";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("approved thesis guards", () => {
  it("excludes PROPOSED theses in submissionRepository.findThesisIdForStudent", async () => {
    vi.mocked(prisma.thesis.findFirst).mockResolvedValue(null);

    const result = await submissionRepository.findThesisIdForStudent("user-1");

    expect(result).toBeNull();
    expect(prisma.thesis.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          student: { userId: "user-1" },
          status: { not: ThesisStatus.PROPOSED },
        },
      }),
    );
  });

  it("excludes PROPOSED theses in submissionRepository.listSupervisedTheses", async () => {
    vi.mocked(prisma.thesis.findMany).mockResolvedValue([]);

    await submissionRepository.listSupervisedTheses("coord-1");

    expect(prisma.thesis.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          coordinator: { userId: "coord-1" },
          status: { not: ThesisStatus.PROPOSED },
        },
      }),
    );
  });

  it("excludes PROPOSED theses in review findSupervisedTheses", async () => {
    vi.mocked(prisma.thesis.findMany).mockResolvedValue([]);

    await findSupervisedTheses("coord-1");

    expect(prisma.thesis.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          coordinator: { userId: "coord-1" },
          status: { not: ThesisStatus.PROPOSED },
        },
      }),
    );
  });

  it("excludes PROPOSED theses in conversationRepository.findThesisIdsForUser", async () => {
    vi.mocked(prisma.thesis.findMany).mockResolvedValue([]);

    await conversationRepository.findThesisIdsForUser("user-1");

    expect(prisma.thesis.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          coordinatorId: { not: null },
          status: { not: ThesisStatus.PROPOSED },
          OR: [
            { student: { userId: "user-1" } },
            { coordinator: { userId: "user-1" } },
          ],
        },
      }),
    );
  });

  it("rejects opening a conversation for a PROPOSED thesis", async () => {
    vi.mocked(prisma.conversation.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.thesis.findUnique).mockResolvedValue({
      status: ThesisStatus.PROPOSED,
      student: { userId: "student-1" },
      coordinator: { userId: "coord-1" },
    } as never);

    await expect(
      conversationRepository.ensureForThesis("thesis-1"),
    ).rejects.toMatchObject({ code: "conflict" });
    expect(prisma.conversation.create).not.toHaveBeenCalled();
  });

  it("rejects creating a milestone for a PROPOSED thesis", async () => {
    vi.mocked(prisma.thesis.findUnique).mockResolvedValue({
      id: "thesis-1",
      status: ThesisStatus.PROPOSED,
      coordinator: { userId: "coord-1" },
    } as never);

    await expect(
      createMilestoneRecord(
        { id: "coord-1", roles: [UserRole.COORDINATOR] },
        {
          thesisId: "thesis-1",
          title: "Outline",
          description: "",
          dueAt: "2026-12-31T00:00:00.000Z",
        },
      ),
    ).rejects.toMatchObject({ code: "invalid_transition" });
    expect(prisma.milestone.create).not.toHaveBeenCalled();
  });
});
