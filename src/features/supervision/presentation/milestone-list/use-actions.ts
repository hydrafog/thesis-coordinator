"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMilestoneAction, toggleMilestoneAction } from "../../actions";

export function useMilestoneActions() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleToggle(milestoneId: string) {
    setError(null);
    startTransition(async () => {
      const result = await toggleMilestoneAction({ milestoneId });
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleDelete(milestoneId: string) {
    setError(null);
    startTransition(async () => {
      const result = await deleteMilestoneAction({ milestoneId });
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return { error, isPending, handleToggle, handleDelete };
}
