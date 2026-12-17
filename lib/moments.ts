import { weekendDays, type Moment, type WeekendConfig } from "./weekend";

export const PART_EMOJI: Record<Moment["part"], string> = {
  morning: "🌅",
  midday: "☀️",
  evening: "🌙",
};

export type NamedMoment = {
  /** Saved with each guest. Counts from the first day, so it survives a change of date. */
  key: string;
  emoji: string;
  /** "Vendredi soir" */
  label: string;
  /** "Ven soir" */
  short: string;
};

export function momentKey(m: Moment): string {
  return `day-${m.day}-${m.part}`;
}

/** The moments of the event in order, named after the real days of the week. */
export function namedMoments(
  c: Pick<WeekendConfig, "startsAt" | "timeZone" | "days" | "moments">,
  locale: string,
  parts: Record<Moment["part"], string>
): NamedMoment[] {
  // One day more than the event: people often leave the day after.
  const days = weekendDays({ ...c, days: c.days + 1 }, locale);
  return c.moments.map((m) => {
    const date = new Date(`${days[m.day].date}T00:00:00Z`);
    const weekday = (style: "long" | "short") => {
      const name = new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: style })
        .format(date)
        .replace(".", "");
      return name.charAt(0).toUpperCase() + name.slice(1);
    };
    return {
      key: momentKey(m),
      emoji: PART_EMOJI[m.part],
      label: `${weekday("long")} ${parts[m.part]}`,
      short: `${weekday("short")} ${parts[m.part]}`,
    };
  });
}
