/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file displays the selected homepage command and its clipboard status.
*/
import { useState } from "react";

export function HomeCommand({ command }: { command: string }) {
  const [status, setStatus] = useState<"idle" | "copying" | "copied" | "failed">("idle");

  async function copy() {
    setStatus("copying");
    try {
      await navigator.clipboard.writeText(command);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="grid grid-cols-[1fr_auto_auto] items-center px-4 py-3 sm:px-5">
      <code className="min-w-0 text-xs wrap-anywhere select-all sm:text-sm">
        <span className="text-accent-purple">caracal</span> {command.replace(/^caracal /, "")}
      </code>
      <button
        type="button"
        className="col-start-3 row-start-1 ml-2 grid size-8 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="Copy command"
        disabled={status === "copying"}
        onClick={copy}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15V5a2 2 0 0 1 2-2h10" />
        </svg>
      </button>
      <span
        role="status"
        className={`text-xs text-muted-foreground ${status === "failed" ? "col-span-3" : "col-start-2 row-start-1 ml-2"}`}
      >
        {status === "copied" && "Copied"}
        {status === "failed" && "Copy failed. Select the command and copy it manually."}
      </span>
    </div>
  );
}
