import type { Activity } from "@/lib/data/types";

const WORDS: Record<string, number> = { midi: 12, noon: 12, minuit: 24, midnight: 24 };

/**
 * Minutes from the start of the day to an hour as people write it: "18h",
 * "13h30-16h", "7-9pm". Before 6 in the morning still belongs to the evening.
 */
export function startMinute(time: string): number {
  const text = time.trim().toLowerCase();
  const word = WORDS[text.split(/[\s-]/)[0]];
  if (word) return word * 60;

  const match = text.match(
    /^(\d{1,2})(?:\s?[h:.]\s?(\d{2}))?h?\s?(am|pm)?(?:\s?[-–]\s?\d{1,2}(?:[:.]\d{2})?\s?(am|pm))?/
  );
  if (!match) return Infinity;
  const half = match[3] ?? match[4];
  let hour = Number(match[1]);
  if (half) hour = (hour % 12) + (half === "pm" ? 12 : 0);
  if (hour > 24) return Infinity;
  return (hour < 6 ? hour + 24 : hour) * 60 + Number(match[2] ?? 0);
}

/** By day, then by hour. Activities without an hour close the day. */
export function sortActivities(activities: Activity[]): Activity[] {
  return activities
    .map((activity) => ({ activity, start: startMinute(activity.time) }))
    .sort(
      (a, b) =>
        a.activity.day - b.activity.day ||
        (a.start === b.start ? 0 : a.start - b.start) ||
        a.activity.name.localeCompare(b.activity.name)
    )
    .map(({ activity }) => activity);
}

/** How many days to show: those of the event, and later ones that are used */
export function daysToShow(activities: Activity[], days: number): number {
  return Math.max(days, ...activities.map((a) => a.day + 1));
}
