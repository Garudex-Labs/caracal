/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

Load the Operator markdown renderer only when a message or open reasoning section needs it.
*/
import { lazy, Suspense, type ComponentType } from "react";

import { cx } from "@/lib/cx";

import type { ResponseProps } from "./response";

function PlainText({ children, className }: ResponseProps) {
  return (
    <div className={cx("wrap-anywhere whitespace-pre-wrap text-sm leading-relaxed", className)}>
      {children}
    </div>
  );
}

// Keep streamed text readable even if the renderer chunk fails to download.
const RichResponse = lazy<ComponentType<ResponseProps>>(() =>
  import("./response")
    .then(({ Response }) => ({ default: Response }))
    .catch(() => ({ default: PlainText })),
);

export function Response(props: ResponseProps) {
  return (
    <Suspense fallback={<PlainText {...props} />}>
      <RichResponse {...props} />
    </Suspense>
  );
}
