import { DossierItemType, ItemStatus } from "@prisma/client";
import { prisma } from "@/core/db/prisma";
import { errorContext, logger } from "@/core/logging/logger";
import {
  generateAssignmentPdf,
  type AssignmentPdfInput,
} from "@/core/pdf/assignment";
import { putObject } from "@/core/storage/minio";
import { createDownloadUrl } from "@/core/storage/signed-url";
import type {
  AssignmentRecordView,
  SupervisedThesisOption,
} from "../domain/assignment";

export async function storeAssignmentRecord(
  input: AssignmentPdfInput,
): Promise<{ pdfKey: string; checksum: string } | null> {
  const generated = generateAssignmentPdf(input);

  try {
    await putObject(generated.pdfKey, generated.buffer, "application/pdf");
  } catch (error) {
    logger.warn("assignment PDF upload skipped", errorContext(error));
    return null;
  }

  const defenseFile = await prisma.defenseFile.upsert({
    where: { thesisId: input.thesisId },
    update: {},
    create: { thesisId: input.thesisId },
    select: { id: true },
  });

  await prisma.defenseFileItem.upsert({
    where: {
      defenseFileId_type: {
        defenseFileId: defenseFile.id,
        type: DossierItemType.APPROVAL_RECORD,
      },
    },
    update: {
      name: "Thesis Assignment Record",
      fileKey: generated.pdfKey,
      status: ItemStatus.COMPLETE,
    },
    create: {
      defenseFileId: defenseFile.id,
      type: DossierItemType.APPROVAL_RECORD,
      name: "Thesis Assignment Record",
      fileKey: generated.pdfKey,
      status: ItemStatus.COMPLETE,
    },
  });

  return { pdfKey: generated.pdfKey, checksum: generated.checksum };
}

export async function findAssignmentForThesis(
  thesisId: string,
  userId: string,
): Promise<AssignmentRecordView | null> {
  const item = await prisma.defenseFileItem.findFirst({
    where: {
      type: DossierItemType.APPROVAL_RECORD,
      fileKey: { not: null },
      defenseFile: { thesisId },
    },
    select: {
      name: true,
      fileKey: true,
      updatedAt: true,
    },
  });

  if (!item || !item.fileKey) {
    return null;
  }

  return {
    thesisId,
    fileName: `${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`,
    fileKey: item.fileKey,
    downloadUrl: createDownloadUrl(item.fileKey, userId),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export async function listSupervisedThesesForCoordinator(
  coordinatorUserId: string,
): Promise<SupervisedThesisOption[]> {
  const theses = await prisma.thesis.findMany({
    where: {
      coordinator: { userId: coordinatorUserId },
      status: { in: ["IN_PROGRESS", "SUBMITTED", "DEFENDED"] },
    },
    include: {
      student: {
        include: { user: { select: { name: true, email: true } } },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return theses.map((thesis) => ({
    thesisId: thesis.id,
    title: thesis.title,
    studentName: thesis.student.user.name ?? thesis.student.user.email,
    studyGroup: thesis.student.studyGroup,
  }));
}
