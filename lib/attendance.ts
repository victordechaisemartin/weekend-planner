import type { Attendee } from "@/lib/data/types";
import { DIETS, type DietKey } from "@/lib/diets";

type Person = Pick<Attendee, "id" | "name" | "diets" | "moments">;

export type DietNeed = { key: DietKey; emoji: string; names: string[] };

export type MomentSummary = { key: string; people: Person[]; diets: DietNeed[] };

/** Who is there at each moment, and what the cook needs to know. */
export function summarise(
  attendees: Person[],
  momentKeys: string[]
): { moments: MomentSummary[]; unanswered: Person[] } {
  return {
    moments: momentKeys.map((key) => {
      const people = attendees.filter((a) => a.moments.includes(key));
      const diets = DIETS.map((diet) => ({
        ...diet,
        names: people.filter((p) => p.diets.includes(diet.key)).map((p) => p.name),
      })).filter((diet) => diet.names.length > 0);
      return { key, people, diets };
    }),
    // Answers about moments that were since removed from the settings do not count.
    unanswered: attendees.filter((a) => !a.moments.some((m) => momentKeys.includes(m))),
  };
}
