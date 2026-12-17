"use client";

import { useSyncExternalStore } from "react";
import { mode } from "@/lib/env";
import { weekend } from "@/weekend.config";
import { demoStart } from "./weekend";

let start: string | undefined;

/**
 * When the event starts. The demo moves a past date forward. That depends on
 * today, so it is only worked out in the browser.
 */
export function useEventStart(): string {
  return useSyncExternalStore(
    () => () => {},
    () => (start ??= mode === "demo" ? demoStart(weekend, new Date()) : weekend.startsAt),
    () => weekend.startsAt
  );
}
