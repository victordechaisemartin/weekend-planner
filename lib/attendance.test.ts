import { describe, expect, it } from "vitest";
import { summarise } from "./attendance";
import { toCsv } from "./csv";

describe("summarise", () => {
  const people = [
    { id: "1", name: "Ana", diets: ["vegetarian", "no-pork"], moments: ["fri", "sat"] },
    { id: "2", name: "Ben", diets: ["no-pork"], moments: ["sat"] },
    { id: "3", name: "Cleo", diets: ["lactose"], moments: [] },
    { id: "4", name: "Dan", diets: [], moments: ["removed"] },
  ];
  const result = summarise(people, ["fri", "sat", "sun"]);

  it("counts who is there at each moment", () => {
    expect(result.moments.map((m) => m.people.map((p) => p.name))).toEqual([["Ana"], ["Ana", "Ben"], []]);
  });

  it("counts no-pork guests, which the original app never did", () => {
    expect(result.moments[1].diets.map((d) => [d.key, d.names])).toEqual([
      ["vegetarian", ["Ana"]],
      ["no-pork", ["Ana", "Ben"]],
    ]);
  });

  it("does not warn about the diet of someone who is away", () => {
    expect(result.moments.flatMap((m) => m.diets).some((d) => d.key === "lactose")).toBe(false);
  });

  it("finds those who have not answered about the current moments", () => {
    expect(result.unanswered.map((p) => p.name)).toEqual(["Cleo", "Dan"]);
  });
});

describe("toCsv", () => {
  it("uses the separator that Excel expects in each language", () => {
    expect(toCsv([["a", "b"], ["c", 1]], "en")).toBe("a,b\r\nc,1");
    expect(toCsv([["a", "b"]], "fr")).toBe("a;b");
  });

  it("keeps names with commas, quotes and line breaks in one cell", () => {
    expect(toCsv([['Ana, "la reine"', "x\ny"]], "en")).toBe('"Ana, ""la reine""","x\ny"');
  });

  it("does not let a name run as a formula", () => {
    expect(toCsv([["=1+1", "@cmd", -5]], "en")).toBe("'=1+1,'@cmd,-5");
  });
});
