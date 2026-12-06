"use client";

import { Button } from "@/core/ui/button";
import { PlacesMeter } from "@/core/ui/progress";
import {
  MAX_COORDINATOR_QUOTA,
  MIN_COORDINATOR_QUOTA,
} from "../../domain/profile";
import type { ProfileFormState } from "./use-profile-form";

function CoordinatorNameSetting({ form }: { form: ProfileFormState }) {
  return (
    <div className="setting">
      <div className="setting__label">
        <label className="field__label" htmlFor="coordinator-name">
          Display name
        </label>
        <span className="muted">Visible in the coordinator directory</span>
      </div>
      <div className="setting__control">
        <input
          id="coordinator-name"
          className="input"
          value={form.displayName}
          onChange={(event) => form.setDisplayName(event.target.value)}
          maxLength={80}
          required
        />
      </div>
    </div>
  );
}

function ResearchAreasSetting({ form }: { form: ProfileFormState }) {
  return (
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
          value={form.researchAreas}
          onChange={(event) => form.setResearchAreas(event.target.value)}
          placeholder="Distributed Systems, Formal Verification, Cloud Security"
          maxLength={300}
          required
        />
      </div>
    </div>
  );
}

function QuotaSetting({
  form,
  acceptedCount,
}: {
  form: ProfileFormState;
  acceptedCount: number;
}) {
  return (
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
          value={form.quota}
          onChange={(event) => form.setQuota(Number(event.target.value))}
        >
          {[5, 6, 7].map((value) => (
            <option key={value} value={value} disabled={value < acceptedCount}>
              {value} students
            </option>
          ))}
        </select>
        <PlacesMeter used={acceptedCount} max={form.quota} />
      </div>
    </div>
  );
}

export function CoordinatorProfileForm({
  form,
  acceptedCount,
}: {
  form: ProfileFormState;
  acceptedCount: number;
}) {
  return (
    <form
      className="card form-grid"
      onSubmit={form.handleCoordinatorSubmit}
      noValidate
    >
      <div className="section">
        <h2 className="section__label">Coordinator supervision profile</h2>
        <p className="muted">
          Set your display name, research areas, and student supervision quota.
        </p>
      </div>

      <CoordinatorNameSetting form={form} />

      <ResearchAreasSetting form={form} />

      <QuotaSetting form={form} acceptedCount={acceptedCount} />

      <div className="cluster">
        <Button type="submit" variant="primary" disabled={form.isPending}>
          {form.isPending ? "Saving..." : "Save coordinator profile"}
        </Button>
      </div>
    </form>
  );
}
