import { describe, expect, it } from "vitest";
import { weekend } from "../weekend.config";
import { defineWeekend, findProblems, formatTime, slug, weekendDays } from "./weekend";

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
    const broken = { ...weekend, name: " ", startsAt: "18/06/2027", days: 0, timeZone: "Paris" };
    expect(findProblems(broken)).toHaveLength(4);
    expect(() => defineWeekend(broken)).toThrow(/weekend\.config\.ts/);
  });
});

describe("slug", () => {
  it("makes safe file names", () => {
    expect(slug("Fête d'Été 2027 🌸")).toBe("fete-d-ete-2027");
    expect(slug("🌸")).toBe("weekend");
  });
});
