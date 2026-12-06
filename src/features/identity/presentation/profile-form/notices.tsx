"use client";

import Link from "next/link";
import { Button } from "@/core/ui/button";
import type { IdentityProfileView } from "../../domain/user";
import type { ProfileFormState } from "./use-profile-form";

function EmailPendingCard({
  profile,
  isPending,
  onResend,
}: {
  profile: IdentityProfileView;
  isPending: boolean;
  onResend: () => void;
}) {
  return (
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
          onClick={onResend}
        >
          Resend confirmation
        </Button>
      </div>
    </section>
  );
}

function SavedNotice({
  message,
  isStudent,
  isCoordinator,
}: {
  message: string;
  isStudent: boolean;
  isCoordinator: boolean;
}) {
  return (
    <div role="status" className="feedback feedback--success split">
      <span>{message}</span>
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
  );
}

export function ProfileNotices({
  profile,
  form,
  isStudent,
  isCoordinator,
}: {
  profile: IdentityProfileView;
  form: ProfileFormState;
  isStudent: boolean;
  isCoordinator: boolean;
}) {
  return (
    <>
      {!profile.emailVerified && (
        <EmailPendingCard
          profile={profile}
          isPending={form.isPending}
          onResend={form.handleResendConfirmation}
        />
      )}

      {form.savedSuccess && (
        <SavedNotice
          message={form.savedSuccess}
          isStudent={isStudent}
          isCoordinator={isCoordinator}
        />
      )}

      {form.feedback && (
        <p role="status" className="feedback">
          {form.feedback}
        </p>
      )}
      {form.error && (
        <p role="alert" className="feedback feedback--error">
          {form.error}
        </p>
      )}
    </>
  );
}
