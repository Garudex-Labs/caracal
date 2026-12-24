/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file provides the read-only surface context that marks a subtree as view-only and gates its mutating controls.
*/
import type { ReactNode } from "react";
import { ViewOnlyContext } from "./viewOnlyContext";

export function ViewOnlyProvider({
  readOnly,
  reason,
  children,
}: {
  readOnly: boolean;
  reason?: string;
  children: ReactNode;
}) {
  return (
    <ViewOnlyContext.Provider value={{ readOnly, reason }}>{children}</ViewOnlyContext.Provider>
  );
}
