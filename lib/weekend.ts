export const LANGUAGES = ["fr", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export const DAY_PARTS = ["morning", "midday", "evening"] as const;

/** Pages that a weekend can do without. News and the profile are always there. */
export const OPTIONAL_PAGES = ["planning", "scores", "cars", "sleeping", "siteMap"] as const;
export type OptionalPage = (typeof OPTIONAL_PAGES)[number];

/** Kinds of places to sleep. Only admins can add a room. */
export const SLEEPING_KINDS = ["tent", "van", "room", "other"] as const;
export type SleepingKind = (typeof SLEEPING_KINDS)[number];

/** A moment when guests say whether they are there. Day 0 is the first day. */
export type Moment = { day: number; part: (typeof DAY_PARTS)[number] };

export type WeekendConfig = {
  language: Language;
  name: string;
  emoji: string;
  tagline: string;
  startsAt: string;
  timeZone: string;
  days: number;
  moments: Moment[];
  pages: OptionalPage[];
  sleeping: SleepingKind[];
  /** Cards for the people on stage. Leave it out when there are none. */
  lineup?: { title: string; emoji: string };
  /** Pools then knockout. Leave it out when there is none. */
  tournament?: { title: string; emoji: string; pools: number };
  /** A card of 25 challenges for the teams */
  bingo?: boolean;
  place: {
    name: string;
    address: string;
    lat: number;
    lng: number;
    country: string;
  };
  dressCode?: string;
};

const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/;

function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Lists what is wrong with a settings file, in words its owner can act on. */
export function findProblems(c: WeekendConfig): string[] {
  const problems: string[] = [];
  function checkList(setting: string, values: readonly string[], known: readonly string[]) {
    for (const value of new Set(values)) {
      if (!known.includes(value)) {
        problems.push(`${setting}: "${value}" should be one of: ${known.join(", ")}`);
      }
      if (values.indexOf(value) !== values.lastIndexOf(value)) {
        problems.push(`${setting}: "${value}" is there twice`);
      }
    }
  }
  if (!LANGUAGES.includes(c.language)) {
    problems.push(`language "${c.language}" should be one of: ${LANGUAGES.join(", ")}`);
  }
  if (!c.name.trim()) problems.push("name is empty");
  if (!ISO_WITH_OFFSET.test(c.startsAt) || Number.isNaN(Date.parse(c.startsAt))) {
    problems.push(`startsAt "${c.startsAt}" should look like 2027-06-18T19:00:00+02:00`);
  }
  if (!isTimeZone(c.timeZone)) {
    problems.push(`timeZone "${c.timeZone}" is not a known zone, for example Europe/Paris`);
  }
  const daysAreUsable = Number.isInteger(c.days) && c.days >= 1 && c.days <= 14;
  if (!daysAreUsable) {
    problems.push("days should be a whole number from 1 to 14");
  }
  if (c.moments.length === 0) problems.push("moments is empty");
  const seen = new Set<string>();
  for (const { day, part } of c.moments) {
    const name = `moments: day ${day}, ${part}`;
    // With a wrong number of days, every moment would be reported too.
    if (daysAreUsable && (!Number.isInteger(day) || day < 0 || day > c.days)) {
      problems.push(`${name}: day should go from 0 (first day) to ${c.days} (the day after)`);
    }
    if (!DAY_PARTS.includes(part)) {
      problems.push(`${name}: part should be one of: ${DAY_PARTS.join(", ")}`);
    }
    if (seen.has(`${day} ${part}`)) problems.push(`${name} is there twice`);
    seen.add(`${day} ${part}`);
  }
  checkList("pages", c.pages, OPTIONAL_PAGES);
  if (c.sleeping.length === 0) problems.push("sleeping is empty");
  checkList("sleeping", c.sleeping, SLEEPING_KINDS);
  if (c.lineup && !c.lineup.title.trim()) problems.push("lineup.title is empty");
  if (c.tournament) {
    const { title, pools } = c.tournament;
    if (!title.trim()) problems.push("tournament.title is empty");
    if (!Number.isInteger(pools) || pools < 1 || pools > 8) {
      problems.push("tournament.pools should be a whole number from 1 to 8");
    }
  }
  if (!c.place.address.trim()) problems.push("place.address is empty");
  if (!(Math.abs(c.place.lat) <= 90)) problems.push("place.lat should be between -90 and 90");
  if (!(Math.abs(c.place.lng) <= 180)) problems.push("place.lng should be between -180 and 180");
  return problems;
}

export function defineWeekend(config: WeekendConfig): WeekendConfig {
  const problems = findProblems(config);
  if (problems.length > 0) {
    throw new Error(`Please fix weekend.config.ts:\n- ${problems.join("\n- ")}`);
  }
  return config;
}

export type WeekendDay = {
  /** Calendar date, YYYY-MM-DD */
  date: string;
  /** Day of the month, "18" */
  number: string;
  /** Short weekday, "VEN" */
  badge: string;
};

/** The calendar days of the event, worked out from its start. */
export function weekendDays(
  c: Pick<WeekendConfig, "startsAt" | "timeZone" | "days">,
  locale = "fr-FR"
): WeekendDay[] {
  // en-CA formats a date as YYYY-MM-DD
  const first = new Intl.DateTimeFormat("en-CA", { timeZone: c.timeZone }).format(
    new Date(c.startsAt)
  );
  return Array.from({ length: c.days }, (_, i) => {
    const day = new Date(`${first}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() + i);
    const part = (options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(day);
    return {
      date: day.toISOString().slice(0, 10),
      number: String(day.getUTCDate()),
      badge: part({ weekday: "short" }).replace(".", "").toUpperCase(),
    };
  });
}

/** "19", the hour on the clock at the event */
function hourAt(date: Date, timeZone: string): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(date)
  );
}

/**
 * The demo must never show an event that is over. Once the date has passed, it
 * moves by whole weeks to at least two weeks from now, same weekday and hour.
 */
export function demoStart(c: Pick<WeekendConfig, "startsAt" | "timeZone">, now: Date): string {
  const start = new Date(c.startsAt);
  if (start > now) return c.startsAt;
  const WEEK = 7 * 86_400_000;
  const weeks = Math.ceil((now.getTime() + 2 * WEEK - start.getTime()) / WEEK);
  const moved = new Date(start.getTime() + weeks * WEEK);
  // A clock change in between shifts the hour by one: put it back.
  let drift = hourAt(start, c.timeZone) - hourAt(moved, c.timeZone);
  if (drift > 12) drift -= 24;
  if (drift < -12) drift += 24;
  moved.setTime(moved.getTime() + drift * 3_600_000);
  return moved.toISOString();
}

/** "18 juin 2027" */
export function formatDate(c: WeekendConfig, locale = "fr-FR"): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: c.timeZone,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(c.startsAt));
}

/** "19:00" */
export function formatTime(c: WeekendConfig, locale = "fr-FR"): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: c.timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(c.startsAt));
}

/** "Flower Weekend" → "flower-weekend", for downloaded file names */
export function slug(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "weekend"
  );
}
