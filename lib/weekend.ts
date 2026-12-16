export type WeekendConfig = {
  name: string;
  emoji: string;
  tagline: string;
  startsAt: string;
  timeZone: string;
  days: number;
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
  if (!c.name.trim()) problems.push("name is empty");
  if (!ISO_WITH_OFFSET.test(c.startsAt) || Number.isNaN(Date.parse(c.startsAt))) {
    problems.push(`startsAt "${c.startsAt}" should look like 2027-06-18T19:00:00+02:00`);
  }
  if (!isTimeZone(c.timeZone)) {
    problems.push(`timeZone "${c.timeZone}" is not a known zone, for example Europe/Paris`);
  }
  if (!Number.isInteger(c.days) || c.days < 1 || c.days > 14) {
    problems.push("days should be a whole number from 1 to 14");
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
