"use client";

import { useState } from "react";

export function useReportsFilters() {
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const changeSearch = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  const changeAction = (value: string) => {
    setActionFilter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setActionFilter("ALL");
    setPage(1);
  };

  return {
    searchQuery,
    actionFilter,
    page,
    setPage,
    changeSearch,
    changeAction,
    clearFilters,
  };
}
