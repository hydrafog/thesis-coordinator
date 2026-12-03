import { AccountStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { idSchema } from "@/lib/validation/schemas";

export interface CoordinatorDirectoryItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  researchAreas: string;
  quota: number;
  acceptedCount: number;
  remainingCapacity: number;
}

export interface IdentityProfileView {
  id: string;
  name: string;
  email: string;
  emailVerified: string | null;
  status: AccountStatus;
  roles: UserRole[];
  studentProfile: {
    id: string;
    studyGroup: string;
  } | null;
  coordinatorProfile: {
    id: string;
    researchAreas: string;
    quota: number;
    acceptedCount: number;
  } | null;
}

export interface AccountSummary {
  id: string;
  name: string;
  email: string;
  status: AccountStatus;
  emailVerified: string | null;
  roles: UserRole[];
  studyGroup: string | null;
  researchAreas: string | null;
  quota: number | null;
  acceptedCount: number | null;
  createdAt: string;
}

export const adminUpdateAccountSchema = z.object({
  userId: idSchema,
  status: z.nativeEnum(AccountStatus),
  roles: z
    .array(z.nativeEnum(UserRole))
    .min(1, "Select at least one role for the account."),
});

export type AdminUpdateAccountInput = z.output<typeof adminUpdateAccountSchema>;
