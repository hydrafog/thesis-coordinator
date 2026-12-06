"use client";

import React from "react";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import {
  CommitteeForm,
  DeleteCommitteeContent,
} from "./committee-controls/dialogs";
import {
  useCommitteeForm,
  useDeleteCommittee,
} from "./committee-controls/use-committee-controls";

interface CommitteeControlsProps {
  users: Array<{ id: string; name: string | null; email: string }>;
}

export function CommitteeControls({ users }: CommitteeControlsProps) {
  const form = useCommitteeForm();

  return (
    <>
      <Button variant="primary" size="sm" onClick={() => form.setOpen(true)}>
        New committee
      </Button>

      <Dialog
        id="new-committee-dialog"
        title="Create defense committee"
        open={form.open}
        onClose={form.handleClose}
      >
        <CommitteeForm users={users} form={form} />
      </Dialog>
    </>
  );
}

interface DeleteCommitteeButtonProps {
  committeeId: string;
  committeeName: string;
}

export function DeleteCommitteeButton({
  committeeId,
  committeeName,
}: DeleteCommitteeButtonProps) {
  const { open, setOpen, loading, error, handleOpen, handleConfirmDelete } =
    useDeleteCommittee(committeeId, committeeName);

  return (
    <>
      <Button size="sm" variant="danger" onClick={handleOpen}>
        Delete
      </Button>

      <Dialog
        id={`delete-committee-${committeeId}`}
        title="Delete committee"
        open={open}
        onClose={() => setOpen(false)}
      >
        <DeleteCommitteeContent
          committeeName={committeeName}
          error={error}
          loading={loading}
          onCancel={() => setOpen(false)}
          onConfirm={handleConfirmDelete}
        />
      </Dialog>
    </>
  );
}
