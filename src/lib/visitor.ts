"use client";

import { useSyncExternalStore } from "react";

const KEY = "ugc-theory-visitor";

/** A random ID this browser keeps to itself. It owns the theories started here. */
function visitorId() {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}

const never = () => () => {};

/** Null while the exported page loads, before the browser's storage can be read. */
export const useVisitorId = () => useSyncExternalStore(never, visitorId, () => null);
