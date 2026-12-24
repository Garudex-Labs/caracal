/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

Sort choices shared by policy sets, policies and Control API keys.
*/
import type { SortState } from "@/components/ui";

export type ColumnSortOption = SortState & { id: string; label: string };

export const NAME_AND_DATE_SORT: ColumnSortOption[] = [
  { id: "name", label: "Name", column: "name", direction: "asc" },
  { id: "reverse", label: "Name (Z–A)", column: "name", direction: "desc" },
  { id: "recent", label: "Newest", column: "created", direction: "desc" },
  { id: "oldest", label: "Oldest", column: "created", direction: "asc" },
];
