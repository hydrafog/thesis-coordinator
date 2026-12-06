"use client";

import { Button } from "@/core/ui/button";
import type { ProfileFormState } from "./use-profile-form";

function StudentNameSetting({ form }: { form: ProfileFormState }) {
  return (
    <div className="setting">
      <div className="setting__label">
        <label className="field__label" htmlFor="student-name">
          Display name
        </label>
        <span className="muted">Shown on proposals and defense records</span>
      </div>
      <div className="setting__control">
        <input
          id="student-name"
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

function StudyGroupSetting({ form }: { form: ProfileFormState }) {
  return (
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
          value={form.studyGroup}
          onChange={(event) => form.setStudyGroup(event.target.value)}
          placeholder="341C1"
          maxLength={32}
          required
        />
      </div>
    </div>
  );
}

export function StudentProfileForm({ form }: { form: ProfileFormState }) {
  return (
    <form
      className="card form-grid"
      onSubmit={form.handleStudentSubmit}
      noValidate
    >
      <div className="section">
        <h2 className="section__label">Student profile</h2>
        <p className="muted">
          Set your display name and academic study group for proposals and
          defense records.
        </p>
      </div>

      <StudentNameSetting form={form} />

      <StudyGroupSetting form={form} />

      <div className="cluster">
        <Button type="submit" variant="primary" disabled={form.isPending}>
          {form.isPending ? "Saving..." : "Save student profile"}
        </Button>
      </div>
    </form>
  );
}
