/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

This file defines the shared view-only context and hook for Console controls.
*/
import { createContext, useContext } from "react";

export interface ViewOnlyState {
  readOnly: boolean;
  reason?: string;
}

export const ViewOnlyContext = createContext<ViewOnlyState>({ readOnly: false });

// Reads the nearest read-only surface. The default is interactive, so a control outside any
// provider is never accidentally disabled - only a subtree explicitly marked read-only gates its
// mutating controls.
export function useViewOnly(): ViewOnlyState {
  return useContext(ViewOnlyContext);
}

export const READ_ONLY_BLOCK_MESSAGE = "Read-only view - changes are disabled here.";
