/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file presents transient feedback and keeps the full notification in the navbar bell.
*/
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { pushNotification } from "@/platform/state/notifications";
import { ToastContext, type ToastMessage } from "./toastContext";
import { useTopDialog } from "./useDialog";

const tones = {
  error: "border-destructive/60 text-destructive",
  success: "border-emerald-500/60 text-emerald-600 dark:text-emerald-400",
  info: "border-border text-muted-foreground",
};

function Toast({ message, remove }: { message: ToastMessage; remove: (id: number) => void }) {
  const { id, tone, title } = message;
  useEffect(() => {
    const timer = window.setTimeout(() => remove(id), tone === "error" ? 8000 : 4000);
    return () => window.clearTimeout(timer);
  }, [id, tone, remove]);

  return (
    <div
      className={`animate-toast-in flex items-center gap-3 rounded-lg border bg-card px-4 py-3 shadow-xl ${tones[tone]}`}
    >
      <span className="grid size-5 shrink-0 place-items-center rounded-full border border-current text-xs font-bold">
        {tone === "error" ? "!" : tone === "success" ? "✓" : "i"}
      </span>
      <span className="break-words text-sm font-medium text-foreground">{title}</span>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const dialog = useTopDialog();
  const nextId = useRef(0);
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const push = useCallback((toast: Omit<ToastMessage, "id">) => {
    // Descriptions can contain account or resource details. Only broadcast the action title.
    const message = { id: nextId.current++, tone: toast.tone, title: toast.title };
    setMessages((current) => [...current.slice(-2), message]);
    pushNotification(toast);
  }, []);
  const remove = useCallback((id: number) => {
    setMessages((current) => current.filter((message) => message.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      {typeof document !== "undefined" && (
        <>
          {createPortal(
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-4 bottom-5 z-[80] flex flex-col items-center gap-2"
            >
              {messages.map((message) => (
                <Toast key={message.id} message={message} remove={remove} />
              ))}
            </div>,
            document.body,
          )}
          {/* Modal screen readers may ignore live regions outside the active dialog. */}
          {createPortal(
            <div className="sr-only">
              <div role="alert">
                {messages
                  .filter((message) => message.tone === "error")
                  .map((message) => (
                    <div key={message.id}>{message.title}</div>
                  ))}
              </div>
              <div role="status">
                {messages
                  .filter((message) => message.tone !== "error")
                  .map((message) => (
                    <div key={message.id}>{message.title}</div>
                  ))}
              </div>
            </div>,
            dialog ?? document.body,
          )}
        </>
      )}
    </ToastContext.Provider>
  );
}
