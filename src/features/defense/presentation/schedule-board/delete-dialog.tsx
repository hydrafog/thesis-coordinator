"use client";

import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import type { ScheduleBoardState } from "./use-schedule-board";

export function DeleteSlotDialog({ board }: { board: ScheduleBoardState }) {
  const { slotToDelete, setSlotToDelete, busySlotId, handleConfirmDelete } =
    board;
  return (
    <Dialog
      id="delete-slot-dialog"
      title="Delete defense slot"
      open={slotToDelete !== null}
      onClose={() => setSlotToDelete(null)}
    >
      {slotToDelete && (
        <div className="form-grid">
          <p>
            Remove the <strong>{slotToDelete.startTime}</strong> slot in Room{" "}
            <strong>{slotToDelete.room}</strong>
            {slotToDelete.studentName ? ` for ${slotToDelete.studentName}` : ""}
            ? This action cannot be undone.
          </p>
          <div className="dialog__actions">
            <Button
              type="button"
              onClick={() => setSlotToDelete(null)}
              disabled={busySlotId !== null}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={busySlotId !== null}
              onClick={handleConfirmDelete}
            >
              {busySlotId ? "Deleting..." : "Delete slot"}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
