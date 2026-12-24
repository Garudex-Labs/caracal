/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file provides the sortable, loading-aware data table for the Console UI.
*/
import type { MouseEvent, ReactNode } from "react";

import { cx } from "@/lib/cx";
import { Skeleton } from "./Primitives";

export type SortDirection = "asc" | "desc";

export interface Column<T> {
  id: string;
  header: string;
  sortable?: boolean;
  align?: "left" | "right";
  width?: string;
  // When set, the column is allowed to shrink and its cell content truncates instead of
  // forcing the table wider. Use for free-form text (names, identifiers, URLs) that can be
  // arbitrarily long. The cell itself must render a truncating/min-w-0 node.
  truncate?: boolean;
  cell: (row: T) => ReactNode;
}

export interface SortState {
  column: string;
  direction: SortDirection;
}

function SortGlyph({ direction }: { direction?: SortDirection }) {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      className={cx(
        direction ? "text-foreground" : "text-muted-foreground",
        direction === "desc" && "rotate-180",
      )}
    >
      <path d={direction ? "m5 16 7-7 7 7" : "m7 9 5-5 5 5m-10 6 5 5 5-5"} />
    </svg>
  );
}

// Leave nested controls and clicks bubbling through React portals to their own handlers.
function isRowClick({ target, currentTarget, defaultPrevented }: MouseEvent<HTMLTableRowElement>) {
  if (defaultPrevented || !(target instanceof Element) || !currentTarget.contains(target))
    return false;
  const control = target.closest(
    'button, a, input, select, textarea, label, [role="button"], [role="link"], [contenteditable], [tabindex]',
  );
  return !control || !currentTarget.contains(control);
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  skeletonRows = 5,
  sort,
  onSortChange,
  empty,
  onRowClick,
  rowLabel = rowKey,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  skeletonRows?: number;
  sort?: SortState;
  onSortChange?: (column: string) => void;
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
  rowLabel?: (row: T) => string;
}) {
  // Reserve space for loading and short pages. Only cap larger pages: two-line
  // identities and wrapped badges can make eight real rows taller than the estimate.
  const HEAD_H = 45;
  const ROW_H = 49;
  const VISIBLE_ROWS = 8;
  const reservedRows = Math.min(Math.max(skeletonRows, 1), VISIBLE_ROWS);
  const minHeight = HEAD_H + reservedRows * ROW_H;
  const maxHeight = rows.length > VISIBLE_ROWS ? HEAD_H + VISIBLE_ROWS * ROW_H : undefined;
  const skeletonCount = Math.min(skeletonRows, VISIBLE_ROWS);

  const showEmpty = !loading && rows.length === 0 && Boolean(empty);

  return (
    <div
      className="flex flex-col overflow-hidden border border-border bg-card"
      style={{ minHeight }}
    >
      {showEmpty ? (
        empty
      ) : (
        <div className="scrollbar-thin relative overflow-auto" style={{ maxHeight }}>
          <table className="w-full min-w-full text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="bg-muted text-left">
                {columns.map((col) => {
                  const direction =
                    col.sortable && onSortChange && sort?.column === col.id
                      ? sort.direction
                      : undefined;
                  return (
                    <th
                      key={col.id}
                      scope="col"
                      aria-sort={
                        direction === "desc" ? "descending" : direction ? "ascending" : undefined
                      }
                      style={col.width ? { width: col.width } : undefined}
                      className={cx(
                        "border-b border-border px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground whitespace-nowrap",
                        col.align === "right" && "text-right",
                        // Keep labels intrinsic and reserve room for the leading identity and its badges.
                        col.truncate && "min-w-32 first:min-w-64",
                      )}
                    >
                      {col.sortable && onSortChange ? (
                        <button
                          type="button"
                          onClick={() => onSortChange(col.id)}
                          aria-label={`Sort by ${col.header}`}
                          className={cx(
                            "inline-flex items-center gap-1 uppercase transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                            col.align === "right" && "flex-row-reverse",
                          )}
                        >
                          {col.header}
                          <SortGlyph direction={direction} />
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading
                ? Array.from({ length: skeletonCount }).map((_, rowIndex) => (
                    <tr key={`skeleton-${rowIndex}`}>
                      {columns.map((col) => (
                        <td key={col.id} className={cx("px-3 py-3", col.truncate && "max-w-0")}>
                          <Skeleton className="h-4 w-28" />
                        </td>
                      ))}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr
                      key={rowKey(row)}
                      onClick={
                        onRowClick
                          ? (event) => {
                              if (isRowClick(event)) onRowClick(row);
                            }
                          : undefined
                      }
                      className={cx(
                        "transition-colors",
                        onRowClick &&
                          "cursor-pointer hover:bg-accent/50 has-[:focus-visible]:bg-accent/50 has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-inset has-[:focus-visible]:ring-ring",
                      )}
                    >
                      {columns.map((col, index) => (
                        <td
                          key={col.id}
                          className={cx(
                            "px-3 py-3 align-middle",
                            col.align === "right" && "text-right",
                            col.truncate && "max-w-0",
                          )}
                        >
                          {index === 0 && onRowClick && (
                            <button
                              type="button"
                              className="sr-only"
                              aria-label={`View details for ${rowLabel(row)}`}
                              onClick={() => onRowClick(row)}
                            />
                          )}
                          {col.cell(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
