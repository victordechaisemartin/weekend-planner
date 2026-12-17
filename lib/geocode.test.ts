import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPlaceFinder } from "./geocode";

function open(answers: Record<string, [string, string]>, gapMs = 0) {
  const asked: string[] = [];
  const times: number[] = [];
  const find = createPlaceFinder({
    country: "France",
    gapMs,
    fetch: async (input) => {
      const query = new URL(String(input)).searchParams.get("q")!;
      asked.push(query);
      times.push(Date.now());
      if (query.startsWith("offline")) throw new Error("offline");
      const hit = answers[query];
      return new Response(JSON.stringify(hit ? [{ lat: hit[0], lon: hit[1] }] : []));
    },
  });
  return { find, asked, times };
}

beforeEach(() => void vi.spyOn(console, "warn").mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe("address search", () => {
  it("looks in the event's country first, then everywhere", async () => {
    const { find, asked } = open({ "Tours, France": ["47.39", "0.69"], "Genève, Suisse": ["46.2", "6.14"] });
    expect(await find([" Tours ", "Genève, Suisse"])).toEqual([
      { address: "Tours", lat: 47.39, lng: 0.69 },
      { address: "Genève, Suisse", lat: 46.2, lng: 6.14 },
    ]);
    expect(asked).toEqual(["Tours, France", "Genève, Suisse, France", "Genève, Suisse"]);
  });

  it("does not add a country that is already there", async () => {
    const { find, asked } = open({});
    await find(["Tours, FRANCE"]);
    expect(asked).toEqual(["Tours, FRANCE"]);
  });

  it("asks nothing for an address that has not changed, nor twice for the same", async () => {
    const { find, asked } = open({ "Nantes, France": ["47.2", "-1.5"] });
    const known = [{ address: "Tours", lat: 1, lng: 2 }];
    expect(await find(["Tours"], known)).toEqual(known);
    await find(["Nantes"]);
    await find(["Nantes"]);
    expect(asked).toEqual(["Nantes, France"]);
  });

  it("looks again for one that was not found before", async () => {
    const { find } = open({ "Tours, France": ["47.39", "0.69"] });
    expect(await find(["Tours"], [{ address: "Tours", lat: null, lng: null }])).toMatchObject([{ lat: 47.39 }]);
  });

  it("keeps the address without its point when the service is down, and stops asking", async () => {
    const { find, asked } = open({});
    expect(await find(["offline", "Tours"])).toEqual([
      { address: "offline", lat: null, lng: null },
      { address: "Tours", lat: null, lng: null },
    ]);
    expect(asked).toHaveLength(1);
  });

  it("waits between two requests", async () => {
    const { find, times } = open({}, 60);
    await find(["Tours", "Nantes"]);
    const gaps = times.slice(1).map((time, i) => time - times[i]);
    expect(gaps).toHaveLength(3);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(58);
  });
});
