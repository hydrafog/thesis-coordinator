"use server";

import { revalidatePath } from "next/cache";
import { ThesisStatus } from "@prisma/client";
import { requireRole, requireUser } from "@/core/auth/guards";
import { prisma } from "@/core/db/prisma";
import { dossierRepository } from "../data/dossier-repository";
import {
  transitionDossierState,
  DossierItemType,
  ItemStatus,
} from "../domain/defense-file";
import { STAFF_ROLES } from "./shared";

export async function submitDossierAction(thesisId: string) {
  try {
    const user = await requireUser();

    const thesis = await prisma.thesis.findFirst({
      where: {
        id: thesisId,
        student: { userId: user.id },
        status: { not: ThesisStatus.PROPOSED },
      },
      select: { id: true },
    });

    if (!thesis) {
      return {
        success: false,
        error: "You can only submit your own defense dossier.",
      };
    }

    const dossier = await dossierRepository.createOrGet(thesisId);
    const transition = transitionDossierState(dossier.state, "SUBMIT");
    if (transition.error) {
      return { success: false, error: transition.error };
    }

    const updated = await dossierRepository.updateState(
      dossier.id,
      transition.newState,
    );
    revalidatePath("/dossiers");
    revalidatePath("/defense");
    return { success: true, dossier: updated };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to submit dossier.",
    };
  }
}

export async function verifyDossierAction(dossierId: string) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const dossier = await dossierRepository.findById(dossierId);
    if (!dossier) {
      return { success: false, error: "Dossier not found." };
    }

    const transition = transitionDossierState(dossier.state, "VERIFY", {
      items: dossier.items,
    });
    if (transition.error) {
      return { success: false, error: transition.error };
    }

    const updated = await dossierRepository.updateState(
      dossier.id,
      transition.newState,
      null,
      new Date(),
    );
    revalidatePath("/dossiers");
    revalidatePath("/defense");
    revalidatePath("/admin/schedule");
    return { success: true, dossier: updated };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to verify dossier.",
    };
  }
}

export async function returnDossierAction(dossierId: string, feedback: string) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const dossier = await dossierRepository.findById(dossierId);
    if (!dossier) {
      return { success: false, error: "Dossier not found." };
    }

    const transition = transitionDossierState(dossier.state, "RETURN", {
      feedback,
    });
    if (transition.error) {
      return { success: false, error: transition.error };
    }

    const updated = await dossierRepository.updateState(
      dossier.id,
      transition.newState,
      feedback,
      null,
    );
    revalidatePath("/dossiers");
    revalidatePath("/defense");
    return { success: true, dossier: updated };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to return dossier.",
    };
  }
}

export async function updateDossierItemStatusAction(
  defenseFileId: string,
  type: DossierItemType,
  status: ItemStatus,
  fileKey?: string | null,
) {
  try {
    const user = await requireUser();
    requireRole(user, ...STAFF_ROLES);

    const item = await dossierRepository.updateItemStatus(
      defenseFileId,
      type,
      status,
      fileKey,
    );
    revalidatePath("/dossiers");
    revalidatePath("/defense");
    return { success: true, item };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update item status.",
    };
  }
}
