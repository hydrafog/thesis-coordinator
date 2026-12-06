"use client";

import React, {
  useMemo,
  useState,
  useTransition,
  type TransitionStartFunction,
} from "react";
import { AccountStatus, UserRole } from "@prisma/client";
import { useToast } from "@/core/ui/toast";
import { adminUpdateAccountAction } from "../../actions";
import type { AccountSummary } from "../../domain/user";
import { filterAccounts } from "./model";

function useFilterState() {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AccountStatus>(
    "ALL",
  );
  const hasFilters =
    Boolean(searchQuery.trim()) ||
    roleFilter !== "ALL" ||
    statusFilter !== "ALL";

  return {
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    hasFilters,
  };
}

function useEditState() {
  const [editing, setEditing] = useState<AccountSummary | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<AccountStatus>(
    AccountStatus.ACTIVE,
  );
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);
  const [error, setError] = useState<string | null>(null);

  function openEditor(account: AccountSummary) {
    setEditing(account);
    setSelectedStatus(account.status);
    setSelectedRoles(account.roles);
    setError(null);
  }

  function toggleRole(role: UserRole) {
    setSelectedRoles((current) =>
      current.includes(role)
        ? current.filter((item) => item !== role)
        : [...current, role],
    );
  }

  return {
    editing,
    setEditing,
    selectedStatus,
    setSelectedStatus,
    selectedRoles,
    setSelectedRoles,
    error,
    setError,
    openEditor,
    toggleRole,
  };
}

type EditState = ReturnType<typeof useEditState>;

function saveAccount(ctx: {
  edit: EditState;
  startTransition: TransitionStartFunction;
  showToast: ReturnType<typeof useToast>["showToast"];
}) {
  const { edit, startTransition, showToast } = ctx;
  const { editing, selectedStatus, selectedRoles, setEditing, setError } = edit;
  if (!editing) {
    return;
  }
  setError(null);
  const targetName = editing.name;
  startTransition(async () => {
    const result = await adminUpdateAccountAction({
      userId: editing.id,
      status: selectedStatus,
      roles: selectedRoles,
    });
    if (!result.success) {
      setError(result.error);
      showToast({ message: result.error, tone: "error" });
      return;
    }
    setEditing(null);
    showToast({
      message: `Updated roles and status for ${targetName}.`,
      tone: "success",
    });
  });
}

export function useAccountsManager(accounts: AccountSummary[]) {
  const { showToast } = useToast();

  const filters = useFilterState();
  const edit = useEditState();
  const [isPending, startTransition] = useTransition();
  const { searchQuery, roleFilter, statusFilter } = filters;

  const filteredAccounts = useMemo(
    () => filterAccounts(accounts, { searchQuery, roleFilter, statusFilter }),
    [accounts, searchQuery, roleFilter, statusFilter],
  );

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    saveAccount({ edit, startTransition, showToast });
  }

  return { ...filters, ...edit, isPending, filteredAccounts, handleSave };
}

export type AccountsManagerState = ReturnType<typeof useAccountsManager>;
