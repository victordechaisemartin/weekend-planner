import { describe, expect, it } from "vitest";
import type { Match, Pair, Round } from "./data/games";
import { poolNames, standings, winnerId } from "./tournament";

const pair = (id: string, pool: string | null = "A"): Pair => ({ id, name: id, teamId: "t", pool });
const match = (pair1Id: string, score1: number, score2: number, pair2Id: string, over: Partial<Match> = {}): Match => ({
  id: `${pair1Id}${pair2Id}`, pair1Id, pair2Id, score1, score2, round: "pool" as Round, completed: true, ...over,
});
const table = (pairs: Pair[], matches: Match[]) =>
  standings("A", pairs, matches).map((s) => [s.pair.id, s.wins, s.draws, s.losses, s.difference]);

describe("pool standings", () => {
  it("count wins from both sides of a match", () => {
    expect(table([pair("a"), pair("b")], [match("a", 10, 7, "b"), match("b", 3, 10, "a")])).toEqual([
      ["a", 2, 0, 0, 10], ["b", 0, 0, 2, -10],
    ]);
  });

  it("count a draw as a draw, worth half a win", () => {
    // The original app gave both pairs a defeat.
    expect(
      table([pair("a"), pair("b"), pair("c")], [match("a", 5, 5, "b"), match("a", 4, 4, "c"), match("b", 10, 0, "c")])
    ).toEqual([["b", 1, 1, 0, 10], ["a", 0, 2, 0, 0], ["c", 0, 1, 1, -10]]);
  });

  it("separate equal pairs by difference, then by points scored", () => {
    const pairs = [pair("a"), pair("b"), pair("c"), pair("x"), pair("y"), pair("z")];
    const matches = [match("a", 10, 8, "x"), match("b", 10, 2, "y"), match("c", 12, 10, "z")];
    expect(table(pairs, matches).slice(0, 3).map(([id]) => id)).toEqual(["b", "c", "a"]);
  });

  it("leave out planned matches, the knockout and other pools", () => {
    const pairs = [pair("a"), pair("b"), pair("other", "B"), pair("free", null)];
    const matches = [
      match("a", 0, 0, "b", { completed: false }),
      match("a", 10, 0, "b", { round: "final" }),
      match("a", 10, 0, "other"),
    ];
    expect(table(pairs, matches)).toEqual([["a", 0, 0, 0, 0], ["b", 0, 0, 0, 0]]);
  });

  it("follow a pair that changes pool", () => {
    const matches = [match("a", 10, 0, "b")];
    expect(table([pair("a"), pair("b", "B")], matches)).toEqual([["a", 0, 0, 0, 0]]);
  });
});

describe("tournament", () => {
  it("names the pools of the settings, and any other in use", () => {
    expect(poolNames(2, [])).toEqual(["A", "B"]);
    expect(poolNames(1, [pair("a", "D"), pair("b", null)])).toEqual(["A", "D"]);
  });

  it("knows who won", () => {
    expect(winnerId(match("a", 1, 2, "b"))).toBe("b");
    expect(winnerId(match("a", 2, 2, "b"))).toBeNull();
    expect(winnerId(match("a", 0, 0, "b", { completed: false }))).toBeNull();
  });
});
