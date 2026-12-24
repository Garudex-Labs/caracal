/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file provides the console tab controls: an underline tab bar and a segmented single-select panel switcher.
*/
import { useId, useState, type ReactNode } from "react";

import { cx } from "@/lib/cx";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export function Tabs({
  label,
  tabs,
  active,
  onChange,
  children,
  segmented = false,
}: {
  label: string;
  tabs: TabItem[];
  active: string;
  onChange: (id: string) => void;
  children: ReactNode;
  segmented?: boolean;
}) {
  const prefix = useId();
  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        className={
          segmented
            ? "flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1"
            : "mb-4 flex items-center gap-6 border-b border-border"
        }
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${prefix}-tab-${tab.id}`}
              aria-controls={`${prefix}-panel-${tab.id}`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => {
                const next = tabIndexForKey(event.key, index, tabs.length);
                if (next === undefined) return;
                event.preventDefault();
                const buttons =
                  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                    '[role="tab"]',
                  );
                buttons?.[next]?.focus();
                onChange(tabs[next].id);
              }}
              className={cx(
                "flex items-center gap-1.5 text-xs font-medium outline-none transition-colors",
                segmented
                  ? "rounded-md px-3 py-1.5 focus-visible:ring-2 focus-visible:ring-ring/40"
                  : "relative -mb-px pb-3 tracking-wide focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                selected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                selected && segmented && "bg-background shadow-sm",
              )}
            >
              {tab.label}
              {typeof tab.count === "number" ? (
                <span className="rounded-full bg-muted px-1.5 py-px text-[10px] font-semibold text-muted-foreground">
                  {tab.count}
                </span>
              ) : null}
              {selected && !segmented ? (
                <span className="absolute inset-x-0 -bottom-px h-px bg-foreground" />
              ) : null}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${prefix}-panel-${tab.id}`}
          aria-labelledby={`${prefix}-tab-${tab.id}`}
          hidden={tab.id !== active}
          tabIndex={0}
          className={segmented ? "rounded-lg border border-border bg-background/40 p-3" : undefined}
        >
          {tab.id === active ? children : null}
        </div>
      ))}
    </>
  );
}

function tabIndexForKey(key: string, index: number, count: number) {
  switch (key) {
    case "ArrowLeft":
      return (index + count - 1) % count;
    case "ArrowRight":
      return (index + 1) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
  }
}

// One selectable segment of a SegmentedTabs control: a short label, an optional count, and the panel
// shown when it is active.
export interface Segment {
  key: string;
  label: string;
  count?: number;
  panel: ReactNode;
}

// The standard compact tool-artifact switcher: every segment sits in a single pill row and only the
// selected panel occupies vertical space, so any surface with several sections stays uniform and
// short regardless of how much it carries. Segments with no content should simply be omitted by the
// caller; the first segment leads. Renders nothing when given no segments.
export function SegmentedTabs({
  segments,
  label,
  className,
}: {
  segments: Segment[];
  label: string;
  className?: string;
}) {
  const [active, setActive] = useState(segments[0]?.key ?? "");
  const current = segments.find((segment) => segment.key === active) ?? segments[0];
  if (!current) return null;
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <Tabs
        label={label}
        tabs={segments.map(({ key, label, count }) => ({ id: key, label, count }))}
        active={current.key}
        onChange={setActive}
        segmented
      >
        {current.panel}
      </Tabs>
    </div>
  );
}
