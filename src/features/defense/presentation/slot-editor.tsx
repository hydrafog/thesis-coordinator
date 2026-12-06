"use client";

import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import {
  CommitteeField,
  DateField,
  RoomField,
  ThesisField,
  TimeField,
} from "./slot-editor/fields";
import { useSlotEditor } from "./slot-editor/use-slot-editor";

interface SlotEditorProps {
  isOpen: boolean;
  onClose: () => void;
  committees: Array<{ id: string; name: string }>;
  verifiedTheses: Array<{
    id: string;
    title: string;
    studentName: string;
  }>;
}

export function SlotEditor({
  isOpen,
  onClose,
  committees,
  verifiedTheses,
}: SlotEditorProps) {
  const form = useSlotEditor(onClose);

  return (
    <Dialog
      id="slot-editor-dialog"
      title="Schedule 20-minute defense slot"
      open={isOpen}
      onClose={form.handleClose}
    >
      <form onSubmit={form.handleSubmit} className="form-grid">
        {form.error && form.conflictDetails.length === 0 && (
          <div role="alert" className="feedback feedback--error">
            {form.error}
          </div>
        )}

        <DateField form={form} />
        <TimeField form={form} />
        <RoomField form={form} />
        <CommitteeField form={form} committees={committees} />
        <ThesisField form={form} verifiedTheses={verifiedTheses} />

        <div className="dialog__actions">
          <Button type="button" onClick={form.handleClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={form.loading}>
            {form.loading ? "Checking conflicts..." : "Save slot"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
