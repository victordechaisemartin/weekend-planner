import { describe, expect, it } from "vitest";
import { weekend } from "../weekend.config";
import { namedMoments } from "./moments";
import { defineWeekend, demoStart, findProblems, formatTime, slug, weekendDays } from "./weekend";

describe("weekendDays", () => {
  it("starts on the day the event starts", () => {
    // The original app showed a Friday 22 May event as Friday 23.
    const days = weekendDays({
      startsAt: "2026-05-22T19:00:00+02:00",
      timeZone: "Europe/Paris",
      days: 3,
    });
    expect(days.map((d) => `${d.badge} ${d.number}`)).toEqual(["VEN 22", "SAM 23", "DIM 24"]);
  });

  it("crosses the end of a month", () => {
    const days = weekendDays({
      startsAt: "2027-07-30T19:00:00+02:00",
      timeZone: "Europe/Paris",
      days: 3,
    });
    expect(days.map((d) => d.date)).toEqual(["2027-07-30", "2027-07-31", "2027-08-01"]);
  });

  it("uses the event's time zone, not the visitor's", () => {
    const late = { startsAt: "2027-06-18T23:30:00-04:00", timeZone: "America/New_York", days: 1 };
    expect(weekendDays(late)[0].date).toBe("2027-06-18");
  });

  it("keeps every day when the clocks change", () => {
    const days = weekendDays({
      startsAt: "2027-03-26T19:00:00+01:00",
      timeZone: "Europe/Paris",
      days: 4,
    });
    expect(days.map((d) => d.number)).toEqual(["26", "27", "28", "29"]);
  });
});

describe("settings checks", () => {
  it("accepts the settings shipped with the template", () => {
    expect(findProblems(weekend)).toEqual([]);
    expect(formatTime(weekend)).toBe("19:00");
  });

  it("explains every mistake at once", () => {
    const broken = { ...weekend, name: " ", startsAt: "18/06/2027", days: 0, timeZone: "Paris", language: "de" as never };
    expect(findProblems(broken)).toHaveLength(5);
    expect(() => defineWeekend(broken)).toThrow(/weekend\.config\.ts/);
  });
});

describe("places to sleep in the settings", () => {
  const problems = (sleeping: string[]) => findProblems({ ...weekend, sleeping: sleeping as never });

  it("are known kinds, each one once, and at least one", () => {
    expect(problems(["room"])).toEqual([]);
    expect(problems([])).toEqual(["sleeping is empty"]);
    expect(problems(["tent", "tent", "tent"])).toEqual(['sleeping: "tent" is there twice']);
    expect(problems(["igloo"])).toEqual(['sleeping: "igloo" should be one of: tent, van, room, other']);
  });
});

describe("pages in the settings", () => {
  const problems = (pages: string[]) => findProblems({ ...weekend, pages: pages as never });

  it("can all be left out, but not misspelled", () => {
    expect(problems([])).toEqual([]);
    expect(problems(["car", "scores", "scores"])).toEqual([
      'pages: "car" should be one of: planning, scores, cars, sleeping, siteMap',
      'pages: "scores" is there twice',
    ]);
  });
});

describe("the line-up in the settings", () => {
  it("can be left out, but not left without a title", () => {
    expect(findProblems({ ...weekend, lineup: undefined })).toEqual([]);
    expect(findProblems({ ...weekend, lineup: { title: " ", emoji: "🎧" } })).toEqual(["lineup.title is empty"]);
  });
});

describe("the games in the settings", () => {
  it("can be left out, and need a usable number of pools", () => {
    expect(findProblems({ ...weekend, tournament: undefined, bingo: undefined })).toEqual([]);
    const tournament = (pools: number) => findProblems({ ...weekend, tournament: { title: "Boules", emoji: "", pools } });
    expect([1, 8].flatMap(tournament)).toEqual([]);
    expect([0, 9, 2.5].flatMap(tournament)).toHaveLength(3);
  });
});

describe("moments", () => {
  const french = { morning: "matin", midday: "midi", evening: "soir" };
  // Fixed so that customising weekend.config.ts dates does not break these.
  const base = {
    startsAt: "2027-06-18T19:00:00+02:00",
    timeZone: "Europe/Paris",
    days: 3,
    moments: [
      { day: 0, part: "evening" as const }, { day: 1, part: "midday" as const },
      { day: 1, part: "evening" as const }, { day: 2, part: "midday" as const },
      { day: 2, part: "evening" as const }, { day: 3, part: "midday" as const },
    ],
  };

  it("are named after the real days, and can fall the day after the event", () => {
    const named = namedMoments(base, "fr-FR", french);
    expect(named.map((m) => m.label)).toEqual([
      "Vendredi soir", "Samedi midi", "Samedi soir", "Dimanche midi", "Dimanche soir", "Lundi midi",
    ]);
    expect(named[0]).toMatchObject({ key: "day-0-evening", short: "Ven soir" });
  });

  it("keep their keys when the event moves, so that answers are not lost", () => {
    const moved = { ...base, startsAt: "2027-07-01T19:00:00+02:00" };
    const keys = (c: typeof base) => namedMoments(c, "fr-FR", french).map((m) => m.key);
    expect(keys(moved)).toEqual(keys(base));
    expect(namedMoments(moved, "fr-FR", french)[0].label).toBe("Jeudi soir");
  });

  it("are checked", () => {
    const check = (moments: typeof weekend.moments) => findProblems({ ...weekend, moments }).length;
    expect(check([])).toBe(1);
    expect(check([{ day: 4, part: "midday" }])).toBe(1);
    expect(check([{ day: 0, part: "night" as never }])).toBe(1);
    expect(check([{ day: 0, part: "evening" }, { day: 0, part: "evening" }])).toBe(1);
  });
});

describe("slug", () => {
  it("makes safe file names", () => {
    expect(slug("Fête d'Été 2027 🌸")).toBe("fete-d-ete-2027");
    expect(slug("🌸")).toBe("weekend");
  });
});

describe("demoStart", () => {
  const event = { startsAt: "2027-06-18T19:00:00+02:00", timeZone: "Europe/Paris" };
  const local = (iso: string) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris", weekday: "long", hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));

  it("keeps a date that is still to come", () => {
    expect(demoStart(event, new Date("2027-01-01T00:00:00Z"))).toBe(event.startsAt);
  });

  it.each(["2027-06-19", "2027-11-20", "2028-03-10", "2030-07-01"])(
    "moves a past date to a later Friday at 19:00, seen on %s",
    (today) => {
      const now = new Date(`${today}T09:00:00Z`);
      const start = demoStart(event, now);
      const daysAway = (Date.parse(start) - now.getTime()) / 86_400_000;
      expect(local(start)).toBe(local(event.startsAt));
      expect(daysAway).toBeGreaterThan(13);
      expect(daysAway).toBeLessThan(22);
    }
  );
});
