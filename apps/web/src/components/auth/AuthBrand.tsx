/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file shares the compact brand link across authentication screens.
*/
import { Link } from "@tanstack/react-router";

import { cx } from "@/lib/cx";

export function AuthBrand({ className }: { className?: string }) {
  return (
    <Link to="/" className={cx("flex items-center justify-center gap-2", className)}>
      <img src="/caracal_sq_light.png" alt="" className="size-8 dark:hidden" />
      <img src="/caracal_sq.png" alt="" className="hidden size-8 dark:block" />
      <span className="font-mono text-base font-semibold tracking-tight">Caracal</span>
    </Link>
  );
}

export function AuthPending() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
      <AuthBrand />
      <p role="status" className="text-sm text-muted-foreground">
        Loading sign-in options…
      </p>
    </div>
  );
}
