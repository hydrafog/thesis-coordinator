"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CommitteeMemberRole } from "@prisma/client";
import { useToast } from "@/core/ui/toast";
import {
  createCommitteeAction,
  deleteCommitteeAction,
} from "@/features/defense/actions";

function validateCommitteeForm(
  name: string,
  presidentId: string,
  memberIds: string[],
): string | null {
  if (!name.trim() || !presidentId) {
    return "Please specify a committee name and select a president.";
  }

  const nonEmptyMembers = memberIds.filter((id) => id.trim() !== "");
  if (memberIds.some((id) => id.trim() === "")) {
    return "Select a user for every added member row or remove unused rows.";
  }

  const allIds = [presidentId, ...nonEmptyMembers];
  if (new Set(allIds).size !== allIds.length) {
    return "President and committee members must be distinct individuals.";
  }
  return null;
}

function buildCommitteeMembers(presidentId: string, memberIds: string[]) {
  const nonEmptyMembers = memberIds.filter((id) => id.trim() !== "");
  return [
    { userId: presidentId, role: CommitteeMemberRole.PRESIDENT },
    ...nonEmptyMembers.map((userId) => ({
      userId,
      role: CommitteeMemberRole.MEMBER,
    })),
  ];
}

function useCommitteeFields() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [presidentId, setPresidentId] = useState("");
  const [memberIds, setMemberIds] = useState<string[]>([]);

  const handleAddMemberRow = () => {
    setMemberIds((prev) => [...prev, ""]);
  };

  const handleUpdateMemberRow = (index: number, value: string) => {
    setMemberIds((prev) => prev.map((id, idx) => (idx === index ? value : id)));
  };

  const handleRemoveMemberRow = (index: number) => {
    setMemberIds((prev) => prev.filter((_, idx) => idx !== index));
  };

  const resetAfterCreate = () => {
    setOpen(false);
    setName("");
    setPresidentId("");
    setMemberIds([]);
  };

  return {
    open,
    setOpen,
    name,
    setName,
    presidentId,
    setPresidentId,
    memberIds,
    handleAddMemberRow,
    handleUpdateMemberRow,
    handleRemoveMemberRow,
    resetAfterCreate,
  };
}

export function useCommitteeForm() {
  const router = useRouter();
  const { showToast } = useToast();

  const fields = useCommitteeFields();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    fields.setOpen(false);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const { name, presidentId, memberIds } = fields;
    const validationError = validateCommitteeForm(name, presidentId, memberIds);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    const members = buildCommitteeMembers(presidentId, memberIds);

    try {
      const res = await createCommitteeAction(name.trim(), members);
      if (!res.success) {
        setError(res.error || "Failed to create committee.");
      } else {
        fields.resetAfterCreate();
        showToast({
          message: `Committee "${name.trim()}" created.`,
          tone: "success",
        });
        router.refresh();
      }
    } catch {
      setError("Unable to create committee. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return { ...fields, error, loading, handleClose, handleSubmit };
}

export type CommitteeFormState = ReturnType<typeof useCommitteeForm>;

export function useDeleteCommittee(committeeId: string, committeeName: string) {
  const router = useRouter();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpen = () => {
    setError(null);
    setOpen(true);
  };

  const handleConfirmDelete = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await deleteCommitteeAction(committeeId);
      if (!res.success) {
        const message = res.error || "Failed to delete committee.";
        setError(message);
        showToast({ message, tone: "error" });
      } else {
        setOpen(false);
        showToast({
          message: `Committee "${committeeName}" deleted.`,
          tone: "success",
        });
        router.refresh();
      }
    } catch {
      const message = "Unable to delete committee. Please try again.";
      setError(message);
      showToast({ message, tone: "error" });
    } finally {
      setLoading(false);
    }
  };

  return { open, setOpen, loading, error, handleOpen, handleConfirmDelete };
}
