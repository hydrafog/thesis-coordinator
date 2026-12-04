"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import { ACCENT_LABELS, THEME_LABELS } from "@/core/ui/appearance";
import {
  AppearanceSettings,
  useAppearance,
} from "@/core/ui/appearance-controls";
import { Button } from "@/core/ui/button";
import { Panel } from "@/core/ui/panel";
import { PlacesMeter } from "@/core/ui/progress";
import { StatusBadge } from "@/core/ui/status-badge";
import { useToast } from "@/core/ui/toast";
import {
  resendConfirmationEmailAction,
  saveCoordinatorProfileAction,
  saveStudentProfileAction,
} from "../actions";
import {
  MAX_COORDINATOR_QUOTA,
  MIN_COORDINATOR_QUOTA,
} from "../domain/profile";
import { ROLE_LABELS } from "../domain/role";
import type { IdentityProfileView } from "../domain/user";

export interface ProfileFormProps {
  profile: IdentityProfileView;
  verifiedParam?: string;
}

export function ProfileForm({ profile, verifiedParam }: ProfileFormProps) {
  const isStudent = profile.roles.includes(UserRole.STUDENT);
  const isCoordinator = profile.roles.includes(UserRole.COORDINATOR);
  const { appearance } = useAppearance();
  const { showToast } = useToast();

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
    verifiedParam === "1"
      ? "Email address confirmed."
      : verifiedParam === "expired"
        ? "Confirmation link expired. Request a new email below."
        : verifiedParam === "invalid"
          ? "Confirmation link is invalid."
          : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const missingFields: string[] = [];
  if (!displayName.trim()) {
    missingFields.push("display name");
  }
  if (isStudent && !studyGroup.trim()) {
    missingFields.push("study group");
  }
  if (isCoordinator && !researchAreas.trim()) {
    missingFields.push("research areas");
  }
  const isProfileComplete = missingFields.length === 0;
  const unlockTarget =
    isStudent && !isCoordinator
      ? "proposals"
      : isCoordinator && !isStudent
        ? "supervision"
        : "proposals and supervision";

  function handleStudentSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSavedSuccess(null);
    setError(null);
    startTransition(async () => {
      const result = await saveStudentProfileAction({
        name: displayName,
        studyGroup,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      const message = "Student profile saved.";
      setSavedSuccess(message);
      showToast({ message, tone: "success" });
    });
  }

  function handleCoordinatorSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSavedSuccess(null);
    setError(null);
    startTransition(async () => {
      const result = await saveCoordinatorProfileAction({
        name: displayName,
        researchAreas,
        quota,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      const message = "Coordinator profile and quota saved.";
      setSavedSuccess(message);
      showToast({ message, tone: "success" });
    });
  }

  function handleResendConfirmation() {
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
      showToast({ message, tone: "info" });
    });
  }

  const acceptedCount = profile.coordinatorProfile?.acceptedCount ?? 0;

  return (
    <div className="workspace">
      <main className="workspace__main" id="main">
        {!profile.emailVerified && (
          <section className="card">
            <div className="split">
              <div>
                <h2 className="section__label">Email confirmation pending</h2>
                <p className="muted">
                  Confirm {profile.email} using the link sent on registration.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={handleResendConfirmation}
              >
                Resend confirmation
              </Button>
            </div>
          </section>
        )}

        {(isStudent || isCoordinator) && (
          <div
            role="status"
            className={`feedback ${
              isProfileComplete ? "feedback--success" : "feedback--warning"
            }`}
          >
            {isProfileComplete ? (
              <strong>Profile complete.</strong>
            ) : (
              <span>
                Complete{" "}
                {missingFields.length === 1
                  ? "this 1 field"
                  : `these ${missingFields.length} fields`}{" "}
                to unlock {unlockTarget}:{" "}
                <strong>{missingFields.join(", ")}</strong>.
              </span>
            )}
          </div>
        )}

        {savedSuccess && (
          <div role="status" className="feedback feedback--success split">
            <span>{savedSuccess}</span>
            <div className="cluster">
              {isStudent && (
                <Link className="btn btn--primary btn--sm" href="/proposals">
                  Browse proposals
                </Link>
              )}
              {isCoordinator && (
                <Link className="btn btn--primary btn--sm" href="/students">
                  Open students
                </Link>
              )}
              <Link className="btn btn--outline btn--sm" href="/overview">
                Go to overview
              </Link>
            </div>
          </div>
        )}

        {feedback && (
          <p role="status" className="feedback">
            {feedback}
          </p>
        )}
        {error && (
          <p role="alert" className="feedback feedback--error">
            {error}
          </p>
        )}

        {isStudent && (
          <form
            className="card form-grid"
            onSubmit={handleStudentSubmit}
            noValidate
          >
            <div className="section__head">
              <h2 className="section__label">Student profile</h2>
              <StatusBadge
                status={isProfileComplete ? "complete" : "pending"}
                label={
                  isProfileComplete ? "Profile complete" : "Action required"
                }
              />
            </div>

            <div className="setting">
              <div className="setting__label">
                <label className="field__label" htmlFor="student-name">
                  Display name
                </label>
                <span className="muted">
                  Shown on proposals and defense records
                </span>
              </div>
              <div className="setting__control">
                <input
                  id="student-name"
                  className="input"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={80}
                  required
                />
              </div>
            </div>

            <div className="setting">
              <div className="setting__label">
                <label className="field__label" htmlFor="study-group">
                  Study group
                </label>
                <span className="muted">
                  University academic group (for example, 341C1 or 442A)
                </span>
              </div>
              <div className="setting__control">
                <input
                  id="study-group"
                  className="input"
                  value={studyGroup}
                  onChange={(event) => setStudyGroup(event.target.value)}
                  placeholder="341C1"
                  maxLength={32}
                  required
                />
              </div>
            </div>

            <div className="cluster">
              <Button type="submit" variant="primary" disabled={isPending}>
                {isPending ? "Saving..." : "Save student profile"}
              </Button>
            </div>
          </form>
        )}

        {isCoordinator && (
          <form
            className="card form-grid"
            onSubmit={handleCoordinatorSubmit}
            noValidate
          >
            <div className="section__head">
              <h2 className="section__label">
                Coordinator supervision profile
              </h2>
              <StatusBadge
                status={profile.coordinatorProfile ? "complete" : "pending"}
                label={`${acceptedCount} of ${quota} supervised`}
              />
            </div>

            <div className="setting">
              <div className="setting__label">
                <label className="field__label" htmlFor="coordinator-name">
                  Display name
                </label>
                <span className="muted">
                  Visible in the coordinator directory
                </span>
              </div>
              <div className="setting__control">
                <input
                  id="coordinator-name"
                  className="input"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={80}
                  required
                />
              </div>
            </div>

            <div className="setting">
              <div className="setting__label">
                <label className="field__label" htmlFor="research-areas">
                  Research areas
                </label>
                <span className="muted">
                  Comma-separated topics students can filter by
                </span>
              </div>
              <div className="setting__control">
                <textarea
                  id="research-areas"
                  className="textarea"
                  value={researchAreas}
                  onChange={(event) => setResearchAreas(event.target.value)}
                  placeholder="Distributed Systems, Formal Verification, Cloud Security"
                  maxLength={300}
                  required
                />
              </div>
            </div>

            <div className="setting">
              <div className="setting__label">
                <label className="field__label" htmlFor="coordinator-quota">
                  Student supervision quota
                </label>
                <span className="muted">
                  Allowed range: {MIN_COORDINATOR_QUOTA}–{MAX_COORDINATOR_QUOTA}{" "}
                  students
                </span>
              </div>
              <div className="setting__control">
                <select
                  id="coordinator-quota"
                  className="select"
                  value={quota}
                  onChange={(event) => setQuota(Number(event.target.value))}
                >
                  {[5, 6, 7].map((value) => (
                    <option
                      key={value}
                      value={value}
                      disabled={value < acceptedCount}
                    >
                      {value} students
                    </option>
                  ))}
                </select>
                <PlacesMeter used={acceptedCount} max={quota} />
              </div>
            </div>

            <div className="cluster">
              <Button type="submit" variant="primary" disabled={isPending}>
                {isPending ? "Saving..." : "Save coordinator profile"}
              </Button>
            </div>
          </form>
        )}

        <Panel
          id="appearance-settings"
          title="Appearance & display"
          defaultCollapsed
        >
          <AppearanceSettings />
        </Panel>
      </main>

      <aside className="workspace__rail">
        <Panel id="account-summary" title="Account details">
          <div className="kv">
            <div className="kv__row">
              <span className="kv__key">Email</span>
              <span className="kv__value">{profile.email}</span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Status</span>
              <span className="kv__value">
                <StatusBadge
                  status={profile.status === "ACTIVE" ? "approved" : "rejected"}
                  label={profile.status}
                />
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Verification</span>
              <span className="kv__value">
                <StatusBadge
                  status={profile.emailVerified ? "complete" : "pending"}
                  label={profile.emailVerified ? "Verified" : "Unverified"}
                />
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Roles</span>
              <span className="kv__value">
                {profile.roles.map((role) => ROLE_LABELS[role]).join(", ")}
              </span>
            </div>
          </div>
        </Panel>

        <Panel id="settings-summary" title="Workspace">
          <div className="kv">
            <div className="kv__row">
              <span className="kv__key">Theme</span>
              <span className="kv__value">
                {THEME_LABELS[appearance.themeMode]}
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Palette</span>
              <span className="kv__value">
                {ACCENT_LABELS[appearance.accent]}
              </span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Zoom</span>
              <span className="kv__value num">{appearance.zoom}%</span>
            </div>
            <div className="kv__row">
              <span className="kv__key">Storage</span>
              <span className="kv__value">Saved in this browser</span>
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
