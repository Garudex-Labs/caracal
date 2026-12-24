/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file renders the Dynamic Client Registration toggle with an explanatory tooltip for zone forms.
*/
import { InfoHint } from "@/components/ui";
import { cx } from "@/lib/cx";

export function DcrField({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-medium text-foreground">
              Dynamic Client Registration (DCR)
            </span>
            <InfoHint label="DCR lets software register short-lived Application identities at runtime. These identities expire automatically and are managed programmatically." />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Allow workloads to register their own client identities at runtime.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Dynamic Client Registration (DCR)"
          onClick={() => onChange(!enabled)}
          className={cx(
            "relative inline-flex h-6 w-10 flex-shrink-0 items-center rounded-full outline-none transition-colors",
            "focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-1 focus-visible:ring-offset-background",
            enabled ? "bg-foreground" : "bg-muted",
          )}
        >
          <span
            className={cx(
              "inline-block h-5 w-5 transform rounded-full bg-background shadow transition-transform",
              enabled ? "translate-x-4.5" : "translate-x-0.5",
            )}
          />
        </button>
      </div>
    </div>
  );
}
