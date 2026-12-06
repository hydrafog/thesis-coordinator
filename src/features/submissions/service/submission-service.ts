import {
  DossierItemType,
  ItemStatus,
  MilestoneState,
  ThesisStatus,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import type { SessionUser } from "@/core/auth/session";
import { getMaxUploadBytes } from "@/core/config/app-config";
import { prisma } from "@/core/db/prisma";
import { extractPdfText } from "@/core/documents/pdf-text";
import { DomainError } from "@/core/errors/domain-error";
import { errorContext, logger } from "@/core/logging/logger";
import { dossierRepository } from "@/features/defense/data/dossier-repository";
import { idSchema, parseInput } from "@/lib/validation/schemas";
import { discardFile, storeFile } from "../data/storage-client";
import {
  submissionRepository,
  type ThesisAccess,
} from "../data/submission-repository";
import { validateUpload } from "../domain/attachment";
import { assertAcceptsUploads, deriveReviewState } from "../domain/submission";
import { toSubmissionView, type SubmissionView } from "./submission-view";

const uploadSchema = z.object({
  thesisId: idSchema,
  submissionId: idSchema.nullable(),
  title: z.string().trim().max(120, "The title is too long."),
  notes: z.string().trim().max(500, "The notes are too long.").nullable(),
  milestoneId: idSchema.nullable(),
});

export interface UploadSubmissionInput {
  actor: SessionUser;
  thesisId: string;
  submissionId: string | null;
  title: string;
  notes: string | null;
  milestoneId: string | null;
  file: File;
}

function isStaff(user: SessionUser): boolean {
  return (
    user.roles.includes(UserRole.ADMINISTRATOR) ||
    user.roles.includes(UserRole.SECRETARY)
  );
}

export function assertThesisMember(
  access: ThesisAccess,
  user: SessionUser,
): void {
  if (
    user.id !== access.studentUserId &&
    user.id !== access.coordinatorUserId &&
    !isStaff(user)
  ) {
    throw new DomainError(
      "forbidden",
      "You do not have access to this thesis.",
    );
  }
}

async function extractTextOrNull(bytes: Buffer): Promise<string | null> {
  try {
    return await extractPdfText(bytes);
  } catch (error) {
    logger.warn("pdf text extraction failed", errorContext(error));
    return null;
  }
}

type UploadFields = z.infer<typeof uploadSchema>;

async function findOwnedThesisAccess(
  thesisId: string,
  actor: SessionUser,
): Promise<ThesisAccess> {
  const access = await submissionRepository.findThesisAccess(thesisId);
  if (!access) {
    throw new DomainError("not_found", "Thesis not found.");
  }
  if (access.studentUserId !== actor.id) {
    throw new DomainError(
      "forbidden",
      "Only the thesis owner can upload drafts.",
    );
  }
  if (access.status === ThesisStatus.PROPOSED) {
    throw new DomainError(
      "invalid_transition",
      "Draft uploads open after your advisor approves the topic.",
    );
  }
  return access;
}

async function assertUploadTarget(
  fields: UploadFields,
  thesisId: string,
): Promise<void> {
  if (fields.submissionId) {
    const state = await submissionRepository.findStateForThesis(
      fields.submissionId,
      thesisId,
    );
    if (!state) {
      throw new DomainError("not_found", "Submission not found.");
    }
    assertAcceptsUploads(state);
  } else if (fields.title === "") {
    throw new DomainError("validation_failed", "A title is required.");
  }
}

async function assertMilestoneBelongs(
  milestoneId: string | null,
  thesisId: string,
): Promise<void> {
  if (
    milestoneId &&
    !(await submissionRepository.milestoneBelongsToThesis(
      milestoneId,
      thesisId,
    ))
  ) {
    throw new DomainError("not_found", "Milestone not found.");
  }
}

export async function uploadSubmissionVersion(
  input: UploadSubmissionInput,
): Promise<{ submissionId: string; version: number }> {
  const fields = parseInput(uploadSchema, input);
  const access = await findOwnedThesisAccess(fields.thesisId, input.actor);
  await assertUploadTarget(fields, access.id);

  const format = validateUpload(
    {
      fileName: input.file.name,
      size: input.file.size,
      mimeType: input.file.type,
    },
    { maxBytes: getMaxUploadBytes() },
  );

  await assertMilestoneBelongs(fields.milestoneId, access.id);

  const bytes = Buffer.from(await input.file.arrayBuffer());
  const stored = await storeFile({
    prefix: `submissions/${access.id}`,
    fileName: input.file.name,
    format,
    bytes,
  });
  const extractedText =
    format === "pdf" ? await extractTextOrNull(bytes) : null;

  try {
    const { submission, fileVersion } = await submissionRepository.addVersion({
      thesisId: access.id,
      submissionId: fields.submissionId,
      title: fields.title,
      notes: fields.notes,
      milestoneId: fields.milestoneId,
      uploadedById: input.actor.id,
      file: stored,
      extractedText,
    });
    return { submissionId: submission.id, version: fileVersion.version };
  } catch (error) {
    await discardFile(stored.fileKey);
    throw error;
  }
}

export async function listSubmissionViews(
  thesisId: string,
  viewer: SessionUser,
): Promise<SubmissionView[]> {
  const access = await submissionRepository.findThesisAccess(thesisId);
  if (!access) {
    throw new DomainError("not_found", "Thesis not found.");
  }
  assertThesisMember(access, viewer);
  const includeSimilarity = viewer.id !== access.studentUserId;
  const details = await submissionRepository.listForThesis(thesisId);
  return details.map((detail) =>
    toSubmissionView(detail, viewer.id, includeSimilarity),
  );
}

export async function lockSubmission(
  actor: SessionUser,
  submissionId: string,
): Promise<void> {
  const access =
    await submissionRepository.findThesisAccessBySubmission(submissionId);
  if (!access) {
    throw new DomainError("not_found", "Submission not found.");
  }
  if (access.coordinatorUserId !== actor.id) {
    throw new DomainError(
      "forbidden",
      "Only the supervisor can lock a submission.",
    );
  }
  const detail = await submissionRepository.findById(submissionId);
  const latestVersion = detail?.fileVersions[0] ?? null;
  const latest = latestVersion?.version ?? null;
  if (!detail || latest === null) {
    throw new DomainError("validation_failed", "There is no version to lock.");
  }
  if (deriveReviewState(latest, detail.reviews) !== "approved") {
    throw new DomainError(
      "invalid_transition",
      "Approve the latest version before locking the submission.",
    );
  }
  await submissionRepository.transition(submissionId, "LOCK", actor.id, null);
  if (detail.milestoneId) {
    await prisma.milestone.updateMany({
      where: { id: detail.milestoneId, state: MilestoneState.PENDING },
      data: { state: MilestoneState.COMPLETED, completedAt: new Date() },
    });
  }
  await dossierRepository.syncDossierItem(
    access.id,
    DossierItemType.FINAL_THESIS,
    ItemStatus.COMPLETE,
    latestVersion?.fileKey ?? null,
  );
  await prisma.thesis.update({
    where: { id: access.id },
    data: { status: ThesisStatus.SUBMITTED },
  });
}

const reasonSchema = z
  .string()
  .trim()
  .min(10, "Describe the correction in at least 10 characters.")
  .max(500, "The reason is too long.");

export async function supersedeSubmission(
  actor: SessionUser,
  submissionId: string,
  reason: string,
): Promise<void> {
  if (!isStaff(actor)) {
    throw new DomainError(
      "forbidden",
      "Only administrators can correct a locked submission.",
    );
  }
  await submissionRepository.transition(
    submissionId,
    "SUPERSEDE",
    actor.id,
    parseInput(reasonSchema, reason),
  );
}

export interface StudentWorkspace {
  thesisId: string;
  milestones: Array<{ id: string; title: string }>;
  submissions: SubmissionView[];
}

export async function loadStudentWorkspace(
  student: SessionUser,
): Promise<StudentWorkspace | null> {
  const thesisId = await submissionRepository.findThesisIdForStudent(
    student.id,
  );
  if (!thesisId) {
    return null;
  }
  const [milestones, submissions] = await Promise.all([
    submissionRepository.listMilestones(thesisId),
    listSubmissionViews(thesisId, student),
  ]);
  return { thesisId, milestones, submissions };
}
