import { describe, expect, it } from "vitest";
import { exampleWeekend } from "../example/weekend";
import { en } from "./en";
import { fr } from "./fr";

function words(value: object, path = ""): [string, string][] {
  return Object.entries(value).flatMap(([key, v]): [string, string][] =>
    typeof v === "object"
      ? words(v as object, `${path}${key}.`)
      : [[`${path}${key}`, typeof v === "function" ? String(v(2)) : String(v)]]
  );
}

describe("languages", () => {
  it("have the same entries, none of them empty", () => {
    expect(words(en).map(([key]) => key)).toEqual(words(fr).map(([key]) => key));
    expect([...words(fr), ...words(en)].filter(([, text]) => !text.trim())).toEqual([]);
  });

  it("count seats properly", () => {
    expect([0, 1, 2].map(fr.news.freeSeats)).toEqual(["0 place libre", "1 place libre", "2 places libres"]);
    expect([0, 1, 2].map(en.news.freeSeats)).toEqual(["0 free seats", "1 free seat", "2 free seats"]);
  });
});

describe("example weekend", () => {
  it.each(["fr", "en"] as const)("only refers to people and things that exist (%s)", (language) => {
    const w = exampleWeekend(new Date(), language, ["a", "b", "c"]);
    const guests = new Set(w.guests.map((g) => g.id));
    const used = [
      ...w.adminIds,
      ...w.reactions.map((r) => r.guestId),
      ...w.cars.map((c) => c.driverId),
      ...w.carPassengers.map((p) => p.guestId),
      ...w.attendance.map((a) => a.guestId),
    ];
    expect(guests.size).toBe(12);
    expect(used.filter((id) => !guests.has(id))).toEqual([]);
    for (const car of w.cars) {
      const inside = w.carPassengers.filter((p) => p.carId === car.id);
      expect(inside.length).toBeLessThanOrEqual(car.seats);
      expect(inside.some((p) => p.guestId === car.driverId)).toBe(false);
    }
  });
});
