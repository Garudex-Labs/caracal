/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

Disclosure behavior for public navigation and the README edition selector.
*/
import { useEffect, useId, useRef, useState } from "react";

export function useSiteMenu() {
  const [mode, setMode] = useState<"hover" | "open" | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const open = mode !== null;

  function close() {
    setMode(null);
  }

  function returnToTrigger() {
    close();
    trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: Event) {
      const target = event.target;
      if (
        target instanceof Node &&
        !trigger.current?.contains(target) &&
        !panel.current?.contains(target)
      ) {
        close();
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (panel.current?.contains(document.activeElement)) trigger.current?.focus();
      close();
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return {
    open,
    close,
    returnToTrigger,
    triggerProps: {
      ref: trigger,
      "aria-expanded": open,
      "aria-controls": open ? id : undefined,
      onClick: () => setMode((current) => (current === "open" ? null : "open")),
    },
    panelProps: { ref: panel, id },
    // A click pins a hover preview. Touch pointers only use the button's native click.
    preview: () => setMode((current) => current ?? "hover"),
    endPreview: () => {
      if (!panel.current?.contains(document.activeElement)) {
        setMode((current) => (current === "hover" ? null : current));
      }
    },
  };
}
