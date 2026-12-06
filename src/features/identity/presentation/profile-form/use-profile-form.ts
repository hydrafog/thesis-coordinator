"use client";

import React, {
  useState,
  useTransition,
  type TransitionStartFunction,
} from "react";
import { useAppearance } from "@/core/ui/appearance-controls";
import { useToast } from "@/core/ui/toast";
import {
  resendConfirmationEmailAction,
  saveCoordinatorProfileAction,
  saveStudentProfileAction,
} from "../../actions";
import type { IdentityProfileView } from "../../domain/user";

function initialFeedback(verifiedParam?: string): string | null {
  return verifiedParam === "1"
    ? "Email address confirmed."
    : verifiedParam === "expired"
      ? "Confirmation link expired. Request a new email below."
      : verifiedParam === "invalid"
        ? "Confirmation link is invalid."
        : null;
}

function useProfileState(profile: IdentityProfileView, verifiedParam?: string) {
  const [displayName, setDisplayName] = useState(profile.name);
  const [studyGroup, setStudyGroup] = useState(
    profile.studentProfile?.studyGroup ?? "",
  );
  const [researchAreas, setResearchAreas] = useState(
    profile.coordinatorProfile?.researchAreas ?? "",
  );
  const [quota, setQuota] = useState<number>(
    profile.coordinatorProfile?.quota ?? 6,
  );
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(
    initialFeedback(verifiedParam),
  );
  const [error, setError] = useState<string | null>(null);

  return {
    displayName,
    setDisplayName,
    studyGroup,
    setStudyGroup,
    researchAreas,
    setResearchAreas,
    quota,
    setQuota,
    savedSuccess,
    setSavedSuccess,
    feedback,
    setFeedback,
    error,
    setError,
  };
}

type ProfileState = ReturnType<typeof useProfileState>;

interface ProfileContext extends ProfileState {
  startTransition: TransitionStartFunction;
  showToast: ReturnType<typeof useToast>["showToast"];
}

function saveStudentProfile(ctx: ProfileContext) {
  const { setFeedback, setSavedSuccess, setError, startTransition } = ctx;
  setFeedback(null);
  setSavedSuccess(null);
  setError(null);
  startTransition(async () => {
    const result = await saveStudentProfileAction({
      name: ctx.displayName,
      studyGroup: ctx.studyGroup,
    });
    if (!result.success) {
      setError(result.error);
      return;
    }
    const message = "Student profile saved.";
    setSavedSuccess(message);
    ctx.showToast({ message, tone: "success" });
  });
}

function saveCoordinatorProfile(ctx: ProfileContext) {
  const { setFeedback, setSavedSuccess, setError, startTransition } = ctx;
  setFeedback(null);
  setSavedSuccess(null);
  setError(null);
  startTransition(async () => {
    const result = await saveCoordinatorProfileAction({
      name: ctx.displayName,
      researchAreas: ctx.researchAreas,
      quota: ctx.quota,
    });
    if (!result.success) {
      setError(result.error);
      return;
    }
    const message = "Coordinator profile and quota saved.";
    setSavedSuccess(message);
    ctx.showToast({ message, tone: "success" });
  });
}

function resendConfirmation(ctx: ProfileContext) {
  const { setFeedback, setError, startTransition } = ctx;
  setFeedback(null);
  setError(null);
  startTransition(async () => {
    const result = await resendConfirmationEmailAction();
    if (!result.success) {
      setError(result.error);
      return;
    }
    const message = result.delivered
      ? "Confirmation email sent. Check your inbox."
      : "Confirmation link generated (SMTP not configured).";
    setFeedback(message);
    ctx.showToast({ message, tone: "info" });
  });
}

export function useProfileForm(
  profile: IdentityProfileView,
  verifiedParam?: string,
) {
  const { appearance } = useAppearance();
  const { showToast } = useToast();
  const state = useProfileState(profile, verifiedParam);
  const [isPending, startTransition] = useTransition();
  const ctx = { ...state, startTransition, showToast };

  function handleStudentSubmit(event: React.FormEvent) {
    event.preventDefault();
    saveStudentProfile(ctx);
  }

  function handleCoordinatorSubmit(event: React.FormEvent) {
    event.preventDefault();
    saveCoordinatorProfile(ctx);
  }

  function handleResendConfirmation() {
    resendConfirmation(ctx);
  }

  return {
    ...state,
    appearance,
    isPending,
    handleStudentSubmit,
    handleCoordinatorSubmit,
    handleResendConfirmation,
  };
}

export type ProfileFormState = ReturnType<typeof useProfileForm>;
