/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

Shared keyboard and focus behavior for modal surfaces, including nested portals.
*/
import { useEffectEvent, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";

type Layer = { surface: HTMLElement; opener: Element | null };
const layers: Layer[] = [];
const listeners = new Set<() => void>();
let previousOverflow = "";

function topDialog() {
  return layers.at(-1)?.surface ?? null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTopDialog() {
  return useSyncExternalStore(subscribe, topDialog, () => null);
}

function tabStops(surface: HTMLElement) {
  const controls = surface.querySelectorAll<HTMLElement>(
    "a[href], button, input, select, textarea, [tabindex], [contenteditable=true], summary",
  );
  return Array.from(controls).filter(
    (node) =>
      node.tabIndex >= 0 &&
      !node.matches(":disabled, input[type=hidden]") &&
      !node.closest("[hidden], [inert]") &&
      getComputedStyle(node).visibility !== "hidden" &&
      (node.checkVisibility?.() ?? true),
  );
}

export function useDialog(open: boolean, onClose?: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  // React applies child autoFocus before the parent's layout effect runs.
  const opener = useMemo(
    () => (open && typeof document !== "undefined" ? document.activeElement : null),
    [open],
  );
  const dismiss = useEffectEvent(() => onClose?.());

  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const surface = ref.current;
    const layer = { surface, opener };
    if (!layers.length) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    layers.push(layer);
    for (const listener of listeners) listener();

    function focusInside() {
      if (surface === topDialog() && !surface.contains(document.activeElement)) {
        (tabStops(surface)[0] ?? surface).focus();
      }
    }
    function onFocus() {
      // Allow another portal's autoFocus and layout effect to finish registering first.
      if (!surface.contains(document.activeElement)) queueMicrotask(focusInside);
    }
    function onKey(event: KeyboardEvent) {
      if (surface !== topDialog() || event.defaultPrevented || event.isComposing) return;
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
      } else if (event.key === "Tab") {
        const stops = tabStops(surface);
        const active = document.activeElement;
        const edge = event.shiftKey ? stops[0] : stops.at(-1);
        if (!stops.length || active === edge || active === surface || !surface.contains(active)) {
          event.preventDefault();
          const target = event.shiftKey ? stops.at(-1) : stops[0];
          (target ?? surface).focus();
        }
      }
    }
    focusInside();
    document.addEventListener("focusin", onFocus);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("keydown", onKey);
      const index = layers.indexOf(layer);
      const above = layers[index + 1];
      layers.splice(index, 1);
      if (!layers.length) document.body.style.overflow = previousOverflow;
      for (const listener of listeners) listener();
      // A parent can unmount before its child (for example, on navigation).
      if (above) {
        if (surface.contains(above.opener)) above.opener = layer.opener;
      } else {
        if (layer.opener instanceof HTMLElement && layer.opener.isConnected) layer.opener.focus();
        const parent = topDialog();
        if (parent && !parent.contains(document.activeElement))
          (tabStops(parent)[0] ?? parent).focus();
      }
    };
  }, [open, opener]);

  return ref;
}
