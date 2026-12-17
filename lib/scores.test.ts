import { describe, expect, it } from "vitest";
import type { Entry, Team } from "./data/games";
import { ranking } from "./scores";

const team = (id: string): Team => ({ id, name: id, color: "red", emoji: "" });
const entry = (teamId: string, points: number): Entry => ({
  id: `${teamId}${points}`, teamId, points, categoryId: "c", description: "", createdAt: "",
});
const places = (teams: string[], entries: Entry[]) =>
  ranking(teams.map(team), entries).map((r) => [r.rank, r.team.id, r.total]);

describe("ranking", () => {
  it("adds points up, penalties included", () => {
    expect(places(["a", "b"], [entry("b", 10), entry("a", 5), entry("b", -2), entry("gone", 99)])).toEqual([
      [1, "b", 8], [2, "a", 5],
    ]);
  });

  it("shares a rank between equal teams, and skips the next", () => {
    expect(places(["c", "b", "a", "d"], [entry("c", 5), entry("a", 5), entry("b", 9), entry("d", 1)])).toEqual([
      [1, "b", 9], [2, "a", 5], [2, "c", 5], [4, "d", 1],
    ]);
  });

  it("works before the first point, and below zero", () => {
    expect(places(["a", "b"], [entry("a", -1)])).toEqual([[1, "b", 0], [2, "a", -1]]);
    expect(places([], [])).toEqual([]);
  });
});
