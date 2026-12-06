import { prisma } from "@/core/db/prisma";
import type { FileAccessContext } from "../domain/file-access";

async function findVersionContext(
  fileKey: string,
): Promise<FileAccessContext | null> {
  const version = await prisma.fileVersion.findUnique({
    where: { fileKey },
    select: {
      fileName: true,
      mimeType: true,
      submission: {
        select: {
          thesis: {
            select: {
              student: { select: { userId: true } },
              coordinator: { select: { userId: true } },
            },
          },
        },
      },
    },
  });
  if (version) {
    const thesis = version.submission.thesis;
    return {
      fileName: version.fileName,
      mimeType: version.mimeType,
      memberUserIds: [thesis.student.userId, thesis.coordinator?.userId].filter(
        (id): id is string => Boolean(id),
      ),
      staffAllowed: true,
    };
  }
  return null;
}

async function findReportContext(
  fileKey: string,
): Promise<FileAccessContext | null> {
  const report = await prisma.supervisorReport.findUnique({
    where: { fileKey },
    select: {
      fileName: true,
      mimeType: true,
      thesis: {
        select: {
          student: { select: { userId: true } },
          coordinator: { select: { userId: true } },
        },
      },
    },
  });
  if (report) {
    return {
      fileName: report.fileName,
      mimeType: report.mimeType,
      memberUserIds: [
        report.thesis.student.userId,
        report.thesis.coordinator?.userId,
      ].filter((id): id is string => Boolean(id)),
      staffAllowed: true,
    };
  }
  return null;
}

async function findAttachmentContext(
  fileKey: string,
): Promise<FileAccessContext | null> {
  const attachment = await prisma.attachment.findUnique({
    where: { fileKey },
    select: {
      fileName: true,
      mimeType: true,
      message: {
        select: {
          conversation: {
            select: { participants: { select: { userId: true } } },
          },
        },
      },
    },
  });
  if (attachment) {
    return {
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      memberUserIds: attachment.message.conversation.participants.map(
        (participant) => participant.userId,
      ),
      staffAllowed: false,
    };
  }
  return null;
}

async function findDossierContext(
  fileKey: string,
): Promise<FileAccessContext | null> {
  const dossierItem = await prisma.defenseFileItem.findFirst({
    where: { fileKey },
    select: {
      name: true,
      defenseFile: {
        select: {
          thesis: {
            select: {
              student: { select: { userId: true } },
              coordinator: { select: { userId: true } },
            },
          },
        },
      },
    },
  });
  if (dossierItem) {
    const thesis = dossierItem.defenseFile.thesis;
    const safeBase = dossierItem.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return {
      fileName: `${safeBase || "document"}.pdf`,
      mimeType: "application/pdf",
      memberUserIds: [thesis.student.userId, thesis.coordinator?.userId].filter(
        (id): id is string => Boolean(id),
      ),
      staffAllowed: true,
    };
  }
  return null;
}

async function findMinutesContext(
  fileKey: string,
): Promise<FileAccessContext | null> {
  const minutes = await prisma.defenseMinutes.findFirst({
    where: { pdfKey: fileKey },
    select: {
      pdfKey: true,
      gradingSession: {
        select: {
          defenseSlot: {
            select: {
              committee: {
                select: {
                  members: { select: { userId: true } },
                },
              },
              thesis: {
                select: {
                  student: { select: { userId: true } },
                  coordinator: { select: { userId: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (minutes) {
    const slot = minutes.gradingSession.defenseSlot;
    const memberUserIds = [
      slot.thesis?.student.userId,
      slot.thesis?.coordinator?.userId,
      ...(slot.committee?.members.map((m) => m.userId) ?? []),
    ].filter((id): id is string => Boolean(id));
    const fileName =
      minutes.pdfKey.split("/").pop() || "official-defense-minutes.pdf";
    return {
      fileName,
      mimeType: "application/pdf",
      memberUserIds,
      staffAllowed: true,
    };
  }
  return null;
}

export async function findFileAccessContext(
  fileKey: string,
): Promise<FileAccessContext | null> {
  return (
    (await findVersionContext(fileKey)) ??
    (await findReportContext(fileKey)) ??
    (await findAttachmentContext(fileKey)) ??
    (await findDossierContext(fileKey)) ??
    (await findMinutesContext(fileKey))
  );
}
