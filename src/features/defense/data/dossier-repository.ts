import { prisma } from "@/core/db/prisma";
import { DossierState, DossierItemType, ItemStatus } from "@prisma/client";

export const DEFAULT_DOSSIER_ITEMS: ReadonlyArray<{
  type: DossierItemType;
  name: string;
}> = [
  { type: DossierItemType.FINAL_THESIS, name: "Final thesis document" },
  {
    type: DossierItemType.COORDINATOR_REPORT,
    name: "Supervisor evaluation report",
  },
  {
    type: DossierItemType.SIMILARITY_REPORT,
    name: "Plagiarism similarity report",
  },
  {
    type: DossierItemType.APPROVAL_RECORD,
    name: "Topic approval & assignment record",
  },
];

export class DossierRepository {
  async findAll(status?: DossierState) {
    return prisma.defenseFile.findMany({
      where: status ? { state: status } : undefined,
      include: {
        thesis: {
          include: {
            student: {
              include: {
                user: {
                  select: { id: true, name: true, email: true },
                },
              },
            },
            coordinator: {
              include: {
                user: {
                  select: { id: true, name: true, email: true },
                },
              },
            },
            submissions: {
              where: { state: "LOCKED" },
              select: { id: true },
              take: 1,
            },
          },
        },
        items: true,
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async findByThesisId(thesisId: string) {
    return prisma.defenseFile.findUnique({
      where: { thesisId },
      include: {
        items: true,
        thesis: {
          include: {
            student: {
              include: {
                user: {
                  select: { id: true, name: true, email: true },
                },
              },
            },
            coordinator: {
              include: {
                user: {
                  select: { id: true, name: true, email: true },
                },
              },
            },
            submissions: {
              where: { state: "LOCKED" },
              select: { id: true },
              take: 1,
            },
          },
        },
      },
    });
  }

  async findById(id: string) {
    return prisma.defenseFile.findUnique({
      where: { id },
      include: {
        items: true,
        thesis: {
          include: {
            student: {
              include: {
                user: {
                  select: { id: true, name: true, email: true },
                },
              },
            },
            coordinator: {
              include: {
                user: {
                  select: { id: true, name: true, email: true },
                },
              },
            },
            submissions: {
              where: { state: "LOCKED" },
              select: { id: true },
              take: 1,
            },
          },
        },
      },
    });
  }

  async createOrGet(thesisId: string) {
    const existing = await this.findByThesisId(thesisId);
    if (existing) {
      const existingTypes = new Set(existing.items.map((item) => item.type));
      const missing = DEFAULT_DOSSIER_ITEMS.filter(
        (item) => !existingTypes.has(item.type),
      );
      if (missing.length === 0) {
        return existing;
      }
      await prisma.defenseFileItem.createMany({
        data: missing.map((item) => ({
          defenseFileId: existing.id,
          type: item.type,
          name: item.name,
          status: ItemStatus.PENDING,
        })),
        skipDuplicates: true,
      });
      return (await this.findByThesisId(thesisId)) ?? existing;
    }

    return prisma.defenseFile.create({
      data: {
        thesisId,
        state: DossierState.DRAFT,
        items: {
          create: DEFAULT_DOSSIER_ITEMS.map((item) => ({
            type: item.type,
            name: item.name,
            status: ItemStatus.PENDING,
          })),
        },
      },
      include: {
        items: true,
        thesis: true,
      },
    });
  }

  async updateState(
    id: string,
    state: DossierState,
    feedback?: string | null,
    verifiedAt?: Date | null,
  ) {
    return prisma.defenseFile.update({
      where: { id },
      data: {
        state,
        feedback,
        verifiedAt,
      },
      include: {
        items: true,
      },
    });
  }

  async updateItemStatus(
    defenseFileId: string,
    type: DossierItemType,
    status: ItemStatus,
    fileKey?: string | null,
  ) {
    return prisma.defenseFileItem.upsert({
      where: {
        defenseFileId_type: {
          defenseFileId,
          type,
        },
      },
      update: {
        status,
        fileKey: fileKey !== undefined ? fileKey : undefined,
      },
      create: {
        defenseFileId,
        type,
        name: type.replace(/_/g, " ").toLowerCase(),
        status,
        fileKey,
      },
    });
  }

  async syncDossierItem(
    thesisId: string,
    type: DossierItemType,
    status: ItemStatus,
    fileKey?: string | null,
  ) {
    const dossier = await this.createOrGet(thesisId);
    return this.updateItemStatus(dossier.id, type, status, fileKey);
  }
}

export const dossierRepository = new DossierRepository();
