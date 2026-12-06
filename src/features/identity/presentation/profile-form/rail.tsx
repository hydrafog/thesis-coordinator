"use client";

import { THEME_LABELS } from "@/core/ui/appearance/state";
import { Panel } from "@/core/ui/panel";
import { StatusBadge } from "@/core/ui/status-badge";
import { ROLE_LABELS } from "../../domain/role";
import type { IdentityProfileView } from "../../domain/user";
import type { ProfileFormState } from "./use-profile-form";

export function AccountSummaryPanel({
  profile,
}: {
  profile: IdentityProfileView;
}) {
  return (
    <Panel id="account-summary" title="Account security">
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
  );
}

export function WorkspaceSummaryPanel({
  appearance,
}: {
  appearance: ProfileFormState["appearance"];
}) {
  return (
    <Panel id="settings-summary" title="Workspace">
      <div className="kv">
        <div className="kv__row">
          <span className="kv__key">Theme</span>
          <span className="kv__value">
            {THEME_LABELS[appearance.themeMode]}
          </span>
        </div>
        <div className="kv__row">
          <span className="kv__key">Text size</span>
          <span className="kv__value num">{appearance.textSize}%</span>
        </div>
        <div className="kv__row">
          <span className="kv__key">Page zoom</span>
          <span className="kv__value num">{appearance.zoom}%</span>
        </div>
        <div className="kv__row">
          <span className="kv__key">Storage</span>
          <span className="kv__value">Saved in this browser</span>
        </div>
      </div>
    </Panel>
  );
}
