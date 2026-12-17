import { DataError } from "@/lib/data/types";
import type { Language } from "@/lib/weekend";
import { weekend } from "@/weekend.config";
import { en } from "./en";
import { namedMoments } from "@/lib/moments";
import { fr, type Dictionary } from "./fr";

const dictionaries: Record<Language, Dictionary> = { fr, en };

/** Every word on screen, in the language set in weekend.config.ts */
export const t = dictionaries[weekend.language];

/** For dates and numbers */
export const locale = { fr: "fr-FR", en: "en-GB" }[weekend.language];

/** "Vendredi 18 juin", for a date such as 2027-06-18 */
export function dayName(date: string): string {
  const name = new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The moments of the event, with their names */
export const moments = namedMoments(weekend, locale, t.parts);

/** A sentence that a guest can understand, for any error. */
export function explain(error: unknown): string {
  return t.errors[error instanceof DataError ? error.code : "failed"];
}

/** "ven. 18 juin à 10:00", on the event's clock: the hour that the driver typed */
export function departure(iso: string): string {
  return new Date(iso).toLocaleString(locale, {
    timeZone: weekend.timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "16 déc., 14:30", on the visitor's own clock */
export function shortDateTime(iso: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
