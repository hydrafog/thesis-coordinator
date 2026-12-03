"use client";

import React, { useState } from "react";
import { CommitteeMemberRole } from "@prisma/client";
import { Button } from "@/core/ui/button";
import { Dialog } from "@/core/ui/dialog";
import { createCommitteeAction } from "@/features/defense/actions";

interface CommitteeControlsProps {
  users: Array<{ id: string; name: string | null; email: string }>;
}

export function CommitteeControls({ users }: CommitteeControlsProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [presidentId, setPresidentId] = useState("");
  const [member1Id, setMember1Id] = useState("");
  const [member2Id, setMember2Id] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !presidentId || !member1Id || !member2Id) {
      setError("Please specify committee name, president, and two members.");
      return;
    }

    if (new Set([presidentId, member1Id, member2Id]).size !== 3) {
      setError("President and members must be distinct individuals.");
      return;
    }

    setLoading(true);
    const members = [
      { userId: presidentId, role: CommitteeMemberRole.PRESIDENT },
      { userId: member1Id, role: CommitteeMemberRole.MEMBER },
      { userId: member2Id, role: CommitteeMemberRole.MEMBER },
    ];

    try {
      const res = await createCommitteeAction(name.trim(), members);
      if (!res.success) {
        setError(res.error || "Failed to create committee.");
      } else {
        setOpen(false);
        setName("");
        setPresidentId("");
        setMember1Id("");
        setMember2Id("");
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
        onClose={() => setOpen(false)}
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
            <label htmlFor="member1-select" className="field__label">
              First committee member
            </label>
            <select
              id="member1-select"
              required
              className="select"
              value={member1Id}
              onChange={(e) => setMember1Id(e.target.value)}
            >
              <option value="">Select member...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name ?? u.email}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="member2-select" className="field__label">
              Second committee member
            </label>
            <select
              id="member2-select"
              required
              className="select"
              value={member2Id}
              onChange={(e) => setMember2Id(e.target.value)}
            >
              <option value="">Select member...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name ?? u.email}
                </option>
              ))}
            </select>
          </div>

          <div className="dialog__actions">
            <Button type="button" onClick={() => setOpen(false)}>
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
