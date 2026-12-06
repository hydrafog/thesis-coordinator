"use client";

import { AccountStatus, UserRole } from "@prisma/client";
import { Button } from "@/core/ui/button";
import { Dialog, DialogActions } from "@/core/ui/dialog";
import { ROLE_LABELS } from "../../domain/role";
import { ALL_ROLES, ALL_STATUSES, ROLE_HINTS } from "./model";
import type { AccountsManagerState } from "./use-accounts-manager";

function StatusField({
  value,
  onChange,
}: {
  value: AccountStatus;
  onChange: (status: AccountStatus) => void;
}) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="account-status">
        Account status
      </label>
      <select
        id="account-status"
        className="select"
        value={value}
        onChange={(event) => onChange(event.target.value as AccountStatus)}
      >
        {ALL_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>
    </div>
  );
}

function RolesField({
  selectedRoles,
  toggleRole,
}: {
  selectedRoles: UserRole[];
  toggleRole: (role: UserRole) => void;
}) {
  return (
    <div className="field">
      <span className="field__label">Assigned roles</span>
      <div className="records">
        {ALL_ROLES.map((role) => {
          const active = selectedRoles.includes(role);
          const checkboxId = `role-checkbox-${role.toLowerCase()}`;
          return (
            <label
              key={role}
              htmlFor={checkboxId}
              className="record"
              style={{ cursor: "pointer" }}
            >
              <div className="record__main">
                <span className="person__name">{ROLE_LABELS[role]}</span>
                <span className="person__sub">{ROLE_HINTS[role]}</span>
              </div>
              <input
                id={checkboxId}
                type="checkbox"
                checked={active}
                onChange={() => toggleRole(role)}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}

export function AccountEditDialog({
  manager,
}: {
  manager: AccountsManagerState;
}) {
  const { editing, setEditing, error, isPending } = manager;
  return (
    <Dialog
      open={editing !== null}
      onClose={() => setEditing(null)}
      title={editing ? `Manage ${editing.name}` : "Manage account"}
    >
      {editing && (
        <form className="form-grid" onSubmit={manager.handleSave}>
          <StatusField
            value={manager.selectedStatus}
            onChange={manager.setSelectedStatus}
          />

          <RolesField
            selectedRoles={manager.selectedRoles}
            toggleRole={manager.toggleRole}
          />

          {error && (
            <div role="alert" className="feedback feedback--error">
              {error}
            </div>
          )}

          <DialogActions>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogActions>
        </form>
      )}
    </Dialog>
  );
}
