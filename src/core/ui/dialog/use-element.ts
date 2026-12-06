"use client";

import { useEffect, useRef } from "react";

function syncOpenState(dialog: HTMLDialogElement, open: boolean) {
  if (open) {
    if (!dialog.open) {
      dialog.showModal();
    }
  } else {
    if (dialog.open) {
      dialog.close();
    }
  }
}

function bindDismissHandlers(dialog: HTMLDialogElement, onClose: () => void) {
  const handleCancel = (e: Event) => {
    e.preventDefault();
    onClose();
  };

  const handleClick = (e: MouseEvent) => {
    const rect = dialog.getBoundingClientRect();
    const isInDialog =
      rect.top <= e.clientY &&
      e.clientY <= rect.top + rect.height &&
      rect.left <= e.clientX &&
      e.clientX <= rect.left + rect.width;

    if (!isInDialog) {
      onClose();
    }
  };

  dialog.addEventListener("cancel", handleCancel);
  dialog.addEventListener("click", handleClick);

  return () => {
    dialog.removeEventListener("cancel", handleCancel);
    dialog.removeEventListener("click", handleClick);
  };
}

export function useDialogElement(open: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    syncOpenState(dialog, open);
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    return bindDismissHandlers(dialog, onClose);
  }, [onClose]);

  return dialogRef;
}
