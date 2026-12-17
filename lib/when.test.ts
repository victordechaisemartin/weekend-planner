import { describe, expect, it } from "vitest";
import { fromInstant, toInstant } from "./when";

describe("departure times", () => {
  it.each([
    ["2027-06-18", "10:00", "Europe/Paris", "2027-06-18T08:00:00.000Z"],
    ["2027-01-18", "10:00", "Europe/Paris", "2027-01-18T09:00:00.000Z"],
    ["2027-06-18", "00:15", "Europe/Paris", "2027-06-17T22:15:00.000Z"],
    ["2027-06-18", "22:00", "America/New_York", "2027-06-19T02:00:00.000Z"],
    ["2027-06-18", "10:00", "Asia/Kolkata", "2027-06-18T04:30:00.000Z"],
    // The clocks change on 28 March 2027, at 2 in the morning.
    ["2027-03-28", "01:30", "Europe/Paris", "2027-03-28T00:30:00.000Z"],
    ["2027-03-28", "03:30", "Europe/Paris", "2027-03-28T01:30:00.000Z"],
  ])("reads %s %s in %s, and back", (date, time, zone, instant) => {
    expect(toInstant(date, time, zone)).toBe(instant);
    expect(fromInstant(instant, zone)).toEqual({ date, time });
  });

  it("reads the times that Supabase sends", () => {
    expect(fromInstant("2027-06-18T08:00:00+00:00", "Europe/Paris")).toEqual({ date: "2027-06-18", time: "10:00" });
  });

  it("refuses a missing date or time", () => {
    expect(toInstant("", "10:00", "Europe/Paris")).toBeNull();
    expect(toInstant("2027-06-18", "", "Europe/Paris")).toBeNull();
    expect(toInstant("", "", "Europe/Paris")).toBeNull();
    expect(toInstant("2027-13-45", "10:00", "Europe/Paris")).toBeNull();
  });
});
