"use client";

import React from "react";
import { Button } from "@/core/ui/button";
import type { CommitteeFormState } from "./use-committee-controls";

type UserOption = { id: string; name: string | null; email: string };

function CommitteeNameField({
  name,
  setName,
}: Pick<CommitteeFormState, "name" | "setName">) {
  return (
    <div className="field">
      <label htmlFor="committee-name" className="field__label">
        Committee name
      </label>
      <input
        id="committee-name"
        type="text"
        required
        placeholder="e.g. Committee A (Applied AI)"
        className="input"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
    </div>
  );
}

function CommitteePresidentField({
  users,
  presidentId,
  setPresidentId,
}: Pick<CommitteeFormState, "presidentId" | "setPresidentId"> & {
  users: UserOption[];
}) {
  return (
    <div className="field">
      <label htmlFor="president-select" className="field__label">
        Committee president
      </label>
      <select
        id="president-select"
        required
        className="select"
        value={presidentId}
        onChange={(e) => setPresidentId(e.target.value)}
      >
        <option value="">Select president...</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name ?? u.email}
          </option>
        ))}
      </select>
    </div>
  );
}

function CommitteeMemberRow({
  users,
  memberId,
  index,
  onUpdate,
  onRemove,
}: {
  users: UserOption[];
  memberId: string;
  index: number;
  onUpdate: (index: number, value: string) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="cluster">
      <select
        aria-label={`Committee member ${index + 1}`}
        required
        className="select"
        value={memberId}
        onChange={(e) => onUpdate(index, e.target.value)}
      >
        <option value="">Select member...</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name ?? u.email}
          </option>
        ))}
      </select>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => onRemove(index)}
      >
        Remove
      </Button>
    </div>
  );
}

function CommitteeMembersField({
  users,
  memberIds,
  handleAddMemberRow,
  handleUpdateMemberRow,
  handleRemoveMemberRow,
}: Pick<
  CommitteeFormState,
  | "memberIds"
  | "handleAddMemberRow"
  | "handleUpdateMemberRow"
  | "handleRemoveMemberRow"
> & { users: UserOption[] }) {
  return (
    <div className="field">
      <div className="section__head">
        <span className="field__label">Additional members</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleAddMemberRow}
        >
          Add Member
        </Button>
      </div>

      {memberIds.length === 0 ? (
        <p className="person__sub">
          A committee requires at least a president. Use &ldquo;Add
          Member&rdquo; to include additional evaluators.
        </p>
      ) : (
        <div className="stack">
          {memberIds.map((memberId, index) => (
            <CommitteeMemberRow
              key={index}
              users={users}
              memberId={memberId}
              index={index}
              onUpdate={handleUpdateMemberRow}
              onRemove={handleRemoveMemberRow}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CommitteeForm({
  users,
  form,
}: {
  users: UserOption[];
  form: CommitteeFormState;
}) {
  return (
    <form onSubmit={form.handleSubmit} className="form-grid">
      {form.error && (
        <div role="alert" className="feedback feedback--error">
          {form.error}
        </div>
      )}

      <CommitteeNameField name={form.name} setName={form.setName} />

      <CommitteePresidentField
        users={users}
        presidentId={form.presidentId}
        setPresidentId={form.setPresidentId}
      />

      <CommitteeMembersField
        users={users}
        memberIds={form.memberIds}
        handleAddMemberRow={form.handleAddMemberRow}
        handleUpdateMemberRow={form.handleUpdateMemberRow}
        handleRemoveMemberRow={form.handleRemoveMemberRow}
      />

      <div className="dialog__actions">
        <Button type="button" onClick={form.handleClose}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={form.loading}>
          {form.loading ? "Creating..." : "Create committee"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteCommitteeContent({
  committeeName,
  error,
  loading,
  onCancel,
  onConfirm,
}: {
  committeeName: string;
  error: string | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <div className="form-grid">
      {error && (
        <div role="alert" className="feedback feedback--error">
          {error}
        </div>
      )}

      <p>
        Are you sure you want to delete <strong>{committeeName}</strong>? This
        action cannot be undone.
      </p>

      <div className="dialog__actions">
        <Button type="button" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={loading}
          onClick={onConfirm}
        >
          {loading ? "Deleting..." : "Delete committee"}
        </Button>
      </div>
    </div>
  );
}
