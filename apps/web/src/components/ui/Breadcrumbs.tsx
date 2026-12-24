/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file provides the Console breadcrumb trail.
*/
import { Link } from "@tanstack/react-router";

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({
  items,
  pageHeading = false,
}: {
  items: Crumb[];
  pageHeading?: boolean;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-xs text-muted-foreground"
    >
      {items.map((item, index) => {
        const last = index === items.length - 1;
        return (
          <div key={`${item.label}-${index}`} className="flex items-center gap-1.5">
            {item.to && !last ? (
              <Link to={item.to} className="transition-colors hover:text-foreground">
                {item.label}
              </Link>
            ) : last && pageHeading ? (
              <h1 aria-current="page" className="font-medium text-foreground">
                {item.label}
              </h1>
            ) : (
              <span className={last ? "font-medium text-foreground" : undefined}>{item.label}</span>
            )}
            {!last ? <span className="text-border">/</span> : null}
          </div>
        );
      })}
    </nav>
  );
}
