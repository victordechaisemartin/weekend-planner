"use client";

import { locale } from "@/lib/i18n";
import { weekend } from "@/weekend.config";
import { useEventStart } from "./useEventStart";
import { weekendDays, type WeekendDay } from "./weekend";

/** The calendar days from the start of the event, as many as asked */
export function useDays(count: number): WeekendDay[] {
  const startsAt = useEventStart();
  return weekendDays({ ...weekend, startsAt, days: count }, locale);
}
