/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file renders the Console utilities in a desktop rail or phone toolbar.
*/
import { navTarget } from "@/platform/nav/appLink";
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { cx } from "@/lib/cx";
import { useSystemZoneView } from "@/platform/api/hooks";
import { isCommunity } from "@/platform/edition/edition";
import { isHideLockedPath } from "@/platform/nav/hideLock";
import { NAV_GROUPS } from "@/platform/nav/navModel";
import { PINNED_NAV_ITEMS, toggleNavItem, useHiddenNavItems } from "@/platform/state/sidebarPrefs";
import { toggleTheme, useTheme } from "@/platform/theme";

const CAL_LINK = "https://calendly.com/ryanmadhuwala/caracal";
const SPONSOR_LINK = "https://github.com/sponsors/RAWx18";
const ISSUE_LINK = "https://github.com/Garudex-Labs/caracal/issues/new/choose";

export function UtilityRail() {
  const theme = useTheme();
  const themeLabel = theme === "dark" ? "Light mode" : "Dark mode";
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const systemView = useSystemZoneView();

  return (
    <aside
      aria-label="Console tools"
      className="relative flex shrink-0 items-center justify-around border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:w-12 md:flex-col md:justify-start md:border-l md:border-t-0 md:pb-0"
    >
      <div className="contents md:flex md:h-14 md:w-full md:shrink-0 md:items-center md:justify-center md:border-b md:border-border">
        <RailButton
          label={themeLabel}
          mobileLabel={themeLabel}
          onClick={toggleTheme}
          icon={
            theme === "dark" ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </>
            ) : (
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
            )
          }
        />
      </div>

      <div className="contents md:flex md:flex-col md:items-center md:gap-1.5 md:py-3">
        <RailButton
          label="Customize"
          mobileLabel="Customize"
          panel={<CustomizePanel />}
          icon={
            <>
              <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" />
              <path d="M1 14h6M9 8h6M17 16h6" />
            </>
          }
        />

        {isHideLockedPath("/app/ai", systemView) ? null : (
          <RailButton
            label="Caracal Operator"
            mobileLabel="Operator"
            to={navTarget("/app/ai")}
            active={/\/app\/ai(?:\/|$)/.test(pathname)}
            icon={
              <>
                <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9z" />
                <path d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17z" />
              </>
            }
          />
        )}
      </div>

      <div className="contents md:mt-auto md:flex md:flex-col md:items-center md:gap-1.5 md:border-t md:border-border md:py-3">
        <RailButton
          label="Contact us"
          mobileLabel="Contact"
          panel={<ContactPanel />}
          icon={
            <>
              <path d="M3 8.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
              <path d="m3.5 8 8.5 6 8.5-6" />
            </>
          }
        />

        <RailButton
          label="Report an issue"
          href={ISSUE_LINK}
          icon={
            <>
              <rect x="8" y="6" width="8" height="12" rx="4" />
              <path d="M19 7l-2 1.5M5 7l2 1.5M3 12h3M18 12h3M19 17l-2-1.5M5 17l2-1.5M12 3v2M9 5l1 1.5h4L15 5" />
            </>
          }
        />

        {isCommunity() ? (
          <RailButton
            label="Sponsor us"
            href={SPONSOR_LINK}
            icon={
              <path d="M19 14c1.5-1.5 3-3.3 3-5.5A4.5 4.5 0 0 0 12 5 4.5 4.5 0 0 0 2 8.5C2 12 6 15 12 20c2-1.7 4.5-3.7 7-6Z" />
            }
          />
        ) : null}
      </div>
    </aside>
  );
}

function RailButton({
  label,
  mobileLabel,
  icon,
  active,
  onClick,
  href,
  to,
  panel,
}: {
  label: string;
  mobileLabel?: string;
  icon: ReactNode;
  active?: boolean;
  onClick?: () => void;
  href?: string;
  to?: string;
  panel?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: Event) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const content = (
    <>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon}
      </svg>
      {mobileLabel ? (
        <span className="text-[11px] font-medium md:hidden">{mobileLabel}</span>
      ) : null}
    </>
  );

  const className = cx(
    "group relative h-14 w-[24vw] flex-col items-center justify-center gap-1 rounded-md md:grid md:h-9 md:w-9 md:place-items-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
    mobileLabel ? "flex" : "hidden",
    (active || open) && "bg-accent text-foreground",
  );

  const floatingLabel = (
    <span className="pointer-events-none absolute right-full top-1/2 z-50 mr-2 -translate-y-1/2 hidden md:flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs font-medium text-popover-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100">
      {label}
    </span>
  );

  if (to) {
    return (
      <Link to={to} aria-label={label} className={className}>
        {content}
        {floatingLabel}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" aria-label={label} className={className}>
        {content}
        {floatingLabel}
      </a>
    );
  }

  return (
    <div ref={rootRef} className="md:relative">
      <button
        ref={triggerRef}
        onClick={panel ? () => setOpen((value) => !value) : onClick}
        aria-label={label}
        aria-expanded={panel ? open : undefined}
        aria-controls={open ? panelId : undefined}
        className={className}
      >
        {content}
        {!open ? floatingLabel : null}
      </button>
      {open ? <div id={panelId}>{panel}</div> : null}
    </div>
  );
}

function ContactPanel() {
  return (
    <div className="absolute bottom-full right-2 z-40 mb-2 max-h-[calc(100dvh-8rem)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto md:bottom-0 md:right-full md:mb-0 md:mr-2 rounded-xl border border-border bg-popover text-left shadow-xl">
      <div className="border-b border-border px-4 py-3">
        <p className="text-sm font-semibold text-foreground">Talk to sales</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Book an Enterprise call - SSO, multi-tenancy, and managed services.
        </p>
      </div>
      <div className="p-4">
        <a
          href={CAL_LINK}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex w-full items-center justify-center rounded-md bg-foreground px-4 py-2.5 text-sm font-medium text-background hover:bg-foreground/90"
        >
          Book an enterprise call
        </a>
      </div>
    </div>
  );
}

function CustomizePanel() {
  const systemView = useSystemZoneView();
  const hidden = useHiddenNavItems();
  const hiddenSet = new Set(hidden);
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !isHideLockedPath(item.to, systemView)),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="absolute bottom-full left-2 z-40 mb-2 flex max-h-[calc(100dvh-8rem)] w-72 max-w-[calc(100vw-1rem)] flex-col md:bottom-auto md:left-auto md:right-full md:top-0 md:mb-0 md:mr-2 rounded-xl border border-border bg-popover text-left shadow-xl">
      <div className="border-b border-border px-3 py-2.5">
        <p className="text-sm font-semibold text-foreground">Customize sidebar</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Choose which pages appear.</p>
      </div>
      <div className="scrollbar-thin max-h-80 overflow-y-auto p-2">
        {groups.map((group) => (
          <div key={group.id} className="mb-2 last:mb-0">
            <div className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {group.label}
            </div>
            {group.items.map((item) => {
              const pinned = PINNED_NAV_ITEMS.has(item.id);
              const visible = pinned || !hiddenSet.has(item.id);
              return (
                <label
                  key={item.id}
                  className={cx(
                    "flex items-center justify-between gap-2 rounded-md px-1.5 py-1.5 text-sm",
                    pinned ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-accent",
                  )}
                >
                  <span className="truncate text-foreground">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={visible}
                    disabled={pinned}
                    onChange={() => toggleNavItem(item.id)}
                    className="h-4 w-4 flex-shrink-0 accent-foreground"
                  />
                </label>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
