"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/core/ui/toast";

interface UseUploadFormOptions {
  maxBytes: number;
  onSuccess?: () => void;
}

async function readFailureMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return body?.error ?? "The upload failed.";
}

export function useUploadForm({ maxBytes, onSuccess }: UseUploadFormOptions) {
  const router = useRouter();
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const limitMb = Math.floor(maxBytes / 1_048_576);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose a PDF or ZIP file.");
      return;
    }
    if (file.size > maxBytes) {
      setError(`Files larger than ${limitMb} MB are not accepted.`);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        body: data,
      });
      if (!response.ok) {
        const message = await readFailureMessage(response);
        setError(message);
        showToast({ message, tone: "error" });
        return;
      }
      form.reset();
      showToast({ message: "Draft uploaded", tone: "success" });
      onSuccess?.();
      router.refresh();
    } catch {
      const message = "Network error while uploading the draft.";
      setError(message);
      showToast({ message, tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return { error, busy, limitMb, handleSubmit };
}
