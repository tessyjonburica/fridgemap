"use client";

import { useSyncExternalStore } from "react";

// One shared ticking clock for every countdown on the page.
const listeners = new Set<() => void>();
// Read lazily in the browser only (never during server rendering).
let now = 0;
let timer: ReturnType<typeof setInterval> | null = null;

function getSnapshot() {
  if (now === 0) now = Date.now();
  return now;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 15_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

/** Current time, refreshed every 15 seconds. Returns null during server render. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
