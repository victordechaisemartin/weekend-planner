import { describe, expect, it } from "vitest";
import { exampleWeekend } from "../example/weekend";
import { en } from "./en";
import { fr } from "./fr";
import { timeAgo } from "./index";
import { poolMatches, standings } from "../tournament";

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

describe("scores", () => {
  it("are read out properly", () => {
    expect([1, -1, 5].map(fr.scores.points)).toEqual(["1 pt", "-1 pt", "5 pts"]);
    expect([1, 2, 3, 4, 11, 21].map(en.scores.rank)).toEqual([
      "1st place", "2nd place", "3rd place", "4th place", "11th place", "21st place",
    ]);
  });

  it("say how long ago", () => {
    const now = Date.parse("2027-06-18T12:00:00Z");
    const ago = (iso: string) => timeAgo(iso, now).replace(/\u00a0/g, " ");
    expect(ago("2027-06-18T11:55:00Z")).toBe("il y a 5 min");
    expect(ago("2027-06-18T09:30:00Z")).toBe("il y a 2 h");
    expect(ago("2027-06-17T10:00:00Z")).toBe("hier");
    // A phone whose clock is late must not announce the future.
    expect(ago("2027-06-18T12:03:00Z")).toBe("cette minute-ci");
  });
});

describe("French", () => {
  it("names cars properly", () => {
    expect(["Emma", "Hugo", "Élise", "Basile", "Yvan"].map(fr.travel.carOf)).toEqual([
      "Voiture d'Emma", "Voiture d'Hugo", "Voiture d'Élise", "Voiture de Basile", "Voiture de Yvan",
    ]);
  });
});

describe("example weekend", () => {
  it.each(["fr", "en"] as const)("only refers to people and things that exist (%s)", (language) => {
    const w = exampleWeekend(new Date(), language, ["a", "b", "c"], "2027-06-18T19:00:00+02:00");
    const guests = new Set(w.guests.map((g) => g.id));
    const used = [
      ...w.adminIds,
      ...w.reactions.map((r) => r.guestId),
      ...w.cars.map((c) => c.driverId),
      ...w.carPassengers.map((p) => p.guestId),
      ...w.bikes.map((b) => b.riderId),
      ...w.sleepingPlaces.map((p) => p.hostId),
      ...w.sleepers.map((s) => s.guestId),
      ...w.attendance.map((a) => a.guestId),
    ];
    expect(guests.size).toBe(12);
    expect(used.filter((id) => !guests.has(id))).toEqual([]);
    for (const car of w.cars) {
      const inside = w.carPassengers.filter((p) => p.carId === car.id);
      expect(inside.length).toBeLessThanOrEqual(car.seats);
      expect(inside.some((p) => p.guestId === car.driverId)).toBe(false);
    }
    for (const place of w.sleepingPlaces) {
      expect(w.sleepers.filter((s) => s.placeId === place.id).length).toBeLessThanOrEqual(place.capacity);
    }
    const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
    const [teams, categories, pairs] = [ids(w.teams), ids(w.categories), ids(w.pairs)];
    expect(w.entries.every((e) => teams.has(e.teamId) && categories.has(e.categoryId))).toBe(true);
    expect(w.pairs.every((p) => teams.has(p.teamId))).toBe(true);
    expect(w.matches.every((m) => pairs.has(m.pair1Id) && pairs.has(m.pair2Id))).toBe(true);
    expect(w.bingo.map((s) => s.position)).toEqual(Array.from({ length: 25 }, (_, i) => i));
    // The semi-finals are played by the first two of each pool.
    const [a1, a2, b1, b2] = ["A", "B"].flatMap((pool) =>
      standings(pool, w.pairs, w.matches).slice(0, 2).map((s) => s.pair.id)
    );
    expect(poolMatches("A", w.pairs, w.matches)).toHaveLength(6);
    expect(w.matches.filter((m) => m.round === "semi").map((m) => [m.pair1Id, m.pair2Id])).toEqual([[a1, b2], [b1, a2]]);
    expect(w.pins.every((p) => p.name && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1)).toBe(true);
    // One bed each, and two people still to place
    expect(new Set(w.sleepers.map((s) => s.guestId)).size).toBe(w.sleepers.length);
    expect(guests.size - w.sleepers.length).toBe(2);
  });
});
