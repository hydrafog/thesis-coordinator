"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CommitteeMemberRole } from "@prisma/client";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { useToast } from "@/core/ui/toast";
import {
  createCommitteeAction,
  deleteCommitteeAction,
} from "@/features/defense/actions";

interface CommitteeControlsProps {
  users: Array<{ id: string; name: string | null; email: string }>;
}

export function CommitteeControls({ users }: CommitteeControlsProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [presidentId, setPresidentId] = useState("");
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAddMemberRow = () => {
    setMemberIds((prev) => [...prev, ""]);
  };

  const handleUpdateMemberRow = (index: number, value: string) => {
    setMemberIds((prev) => prev.map((id, idx) => (idx === index ? value : id)));
  };

  const handleRemoveMemberRow = (index: number) => {
    setMemberIds((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleClose = () => {
    setOpen(false);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !presidentId) {
      setError("Please specify a committee name and select a president.");
      return;
    }

    const nonEmptyMembers = memberIds.filter((id) => id.trim() !== "");
    if (memberIds.some((id) => id.trim() === "")) {
      setError(
        "Select a user for every added member row or remove unused rows.",
      );
      return;
    }

    const allIds = [presidentId, ...nonEmptyMembers];
    if (new Set(allIds).size !== allIds.length) {
      setError("President and committee members must be distinct individuals.");
      return;
    }

    setLoading(true);
    const members = [
      { userId: presidentId, role: CommitteeMemberRole.PRESIDENT },
      ...nonEmptyMembers.map((userId) => ({
        userId,
        role: CommitteeMemberRole.MEMBER,
      })),
    ];

    try {
      const res = await createCommitteeAction(name.trim(), members);
      if (!res.success) {
        setError(res.error || "Failed to create committee.");
      } else {
        setOpen(false);
        setName("");
        setPresidentId("");
        setMemberIds([]);
        showToast({
          message: `Committee "${name.trim()}" created.`,
          tone: "success",
        });
        router.refresh();
      }
    } catch {
      setError("Unable to create committee. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        New committee
      </Button>

      <Dialog
        id="new-committee-dialog"
        title="Create defense committee"
        open={open}
        onClose={handleClose}
      >
        <form onSubmit={handleSubmit} className="form-grid">
          {error && (
            <div role="alert" className="feedback feedback--error">
              {error}
            </div>
          )}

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

          <div className="field">
            <div className="section__head">
              <span className="field__label">Additional members</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAddMemberRow}
              >
                + Add Member
              </Button>
            </div>

            {memberIds.length === 0 ? (
              <p className="person__sub">
                A committee requires at least a president. Use &ldquo;+ Add
                Member&rdquo; to include additional evaluators.
              </p>
            ) : (
              <div className="stack">
                {memberIds.map((memberId, index) => (
                  <div key={index} className="cluster">
                    <select
                      aria-label={`Committee member ${index + 1}`}
                      required
                      className="select"
                      value={memberId}
                      onChange={(e) =>
                        handleUpdateMemberRow(index, e.target.value)
                      }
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
                      onClick={() => handleRemoveMemberRow(index)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="dialog__actions">
            <Button type="button" onClick={handleClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create committee"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

interface DeleteCommitteeButtonProps {
  committeeId: string;
  committeeName: string;
}

export function DeleteCommitteeButton({
  committeeId,
  committeeName,
}: DeleteCommitteeButtonProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await deleteCommitteeAction(committeeId);
      if (!res.success) {
        const message = res.error || "Failed to delete committee.";
        setError(message);
        showToast({ message, tone: "error" });
      } else {
        setOpen(false);
        showToast({
          message: `Committee "${committeeName}" deleted.`,
          tone: "success",
        });
        router.refresh();
      }
    } catch {
      const message = "Unable to delete committee. Please try again.";
      setError(message);
      showToast({ message, tone: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        size="sm"
        variant="danger"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Delete
      </Button>

      <Dialog
        id={`delete-committee-${committeeId}`}
        title="Delete committee"
        open={open}
        onClose={() => setOpen(false)}
      >
        <div className="form-grid">
          {error && (
            <div role="alert" className="feedback feedback--error">
              {error}
            </div>
          )}

          <p>
            Are you sure you want to delete <strong>{committeeName}</strong>?
            This action cannot be undone.
          </p>

          <div className="dialog__actions">
            <Button
              type="button"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={loading}
              onClick={handleConfirmDelete}
            >
              {loading ? "Deleting..." : "Delete committee"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
