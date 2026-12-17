import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoSource, STORAGE_KEY } from "./source";
import type { KeyValueStorage } from "./store";

const MOMENTS = ["day-0-evening", "day-1-midday", "day-1-evening", "day-2-midday"];
const NOW = new Date("2027-06-01T12:00:00Z");

function memoryStorage(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

let storage: ReturnType<typeof memoryStorage>;
const open = (over: Partial<Parameters<typeof createDemoSource>[0]> = {}) =>
  createDemoSource({ storage, language: "fr", moments: MOMENTS, now: () => NOW, ...over });

beforeEach(() => {
  storage = memoryStorage();
});

describe("demo news", () => {
  it("shows pinned posts first, then the newest", async () => {
    const list = await open().source.news.list();
    expect(list.map((a) => a.id)).toEqual(["welcome", "seats", "planning"]);
  });

  it("counts guests, cars and free seats, with one car full", async () => {
    // 3 + 4 + 2 seats, of which 3 + 1 + 1 are taken
    expect(await open().source.news.counts()).toEqual({ guests: 12, cars: 3, freeSeats: 4 });
  });

  it("counts a reaction once per person, and takes it back", async () => {
    const { source } = open();
    const flower = async () => (await source.news.list())[0].reactions[0];
    expect(await flower()).toEqual({ emoji: "🌸", count: 4, mine: false });
    await source.news.react("welcome", "🌸", true);
    await source.news.react("welcome", "🌸", true);
    expect(await flower()).toEqual({ emoji: "🌸", count: 5, mine: true });
    await source.news.react("welcome", "🌸", false);
    expect(await flower()).toEqual({ emoji: "🌸", count: 4, mine: false });
  });

  it("stops guests from writing, as the database does", async () => {
    const { source } = open();
    const refused = expect.objectContaining({ code: "not_allowed" });
    await expect(source.news.create({ message: "Hi", pinned: false })).rejects.toEqual(refused);
    await expect(source.news.update("seats", { pinned: true })).rejects.toEqual(refused);
    await expect(source.news.remove("seats")).rejects.toEqual(refused);
    expect(await source.news.list()).toHaveLength(3);
  });

  it("lets an admin post, edit, pin and delete", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await source.news.create({ message: "  Bonjour  ", pinned: false });
    const post = (await source.news.list()).find((a) => a.message === "Bonjour")!;
    expect(post.createdAt).toBe(NOW.toISOString());
    await source.news.update(post.id, { message: "Salut", pinned: true });
    expect((await source.news.list())[0]).toMatchObject({ message: "Salut", pinned: true });
    await source.news.remove(post.id);
    expect(await source.news.list()).toHaveLength(3);
  });

  it("refuses empty text and unknown posts", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await expect(source.news.create({ message: " \n ", pinned: false })).rejects.toMatchObject({ code: "invalid" });
    await expect(source.news.update("nope", { pinned: true })).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("demo profile", () => {
  it("belongs to whoever the visitor is", async () => {
    const { source, controls } = open();
    expect(await source.profile.get()).toMatchObject({ name: "Basile", snores: true, moments: [...MOMENTS].sort() });
    controls.setPersona("admin");
    expect(await source.profile.get()).toMatchObject({ name: "Alix", diets: ["vegetarian"] });
  });

  it("saves every answer, for that guest only", async () => {
    const { source } = open();
    const answers = {
      name: "  Bastien ", diets: ["no-pork", "lactose"], beer: 0, wine: 3, spirits: 2,
      snores: false, moments: ["day-1-midday", "day-0-evening"],
    } as const;
    await source.profile.save({ ...answers, diets: [...answers.diets], moments: [...answers.moments] });
    expect(await source.profile.get()).toEqual({
      ...answers, name: "Bastien", diets: ["lactose", "no-pork"], moments: ["day-0-evening", "day-1-midday"],
    });
    expect(await source.session.get()).toMatchObject({ guest: { name: "Bastien" } });
    const list = await source.attendance.list();
    expect(list).toHaveLength(12);
    expect(list.find((a) => a.name === "Emma")!.moments).toEqual(MOMENTS);
  });

  it("refuses a missing or endless name", async () => {
    const { source } = open();
    const profile = await source.profile.get();
    for (const name of ["   ", "x".repeat(81)]) {
      await expect(source.profile.save({ ...profile, name })).rejects.toMatchObject({ code: "invalid" });
    }
  });

  it("lists everyone in alphabetical order", async () => {
    const names = (await open().source.attendance.list()).map((a) => a.name);
    expect(names.slice(0, 3)).toEqual(["Alix", "Basile", "Chloé"]);
    expect(names.at(-1)).toBe("Léon");
  });
});

describe("demo visitor", () => {
  it("starts as a guest and can become an admin", async () => {
    const { source, controls } = open();
    expect(await source.session.get()).toMatchObject({ status: "ready", isAdmin: false });
    controls.setPersona("admin");
    expect(await source.session.get()).toMatchObject({ guest: { name: "Alix" }, isAdmin: true });
  });
});

describe("demo storage", () => {
  it("remembers changes after a reload, until reset", async () => {
    await open().source.news.react("seats", "🎉", true);
    const reopened = open();
    const mine = async () =>
      (await reopened.source.news.list()).find((a) => a.id === "seats")!.reactions[1].mine;
    expect(await mine()).toBe(true);
    reopened.controls.reset();
    expect(await mine()).toBe(false);
  });

  it("tells the screens when something changes", async () => {
    const { source } = open();
    const onChange = vi.fn();
    const stop = source.news.subscribe(onChange);
    await source.news.react("seats", "🎉", true);
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
    await source.news.react("seats", "🎉", false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it.each(["not json", '{"version":0}', "null"])("ignores unusable saved data: %s", async (saved) => {
    storage.map.set(STORAGE_KEY, saved);
    expect(await open().source.news.list()).toHaveLength(3);
  });

  it("still works when the browser blocks storage", async () => {
    const blocked: KeyValueStorage = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("blocked"); },
      removeItem: () => { throw new Error("blocked"); },
    };
    const { source } = open({ storage: blocked });
    await source.news.react("seats", "🎉", true);
    expect((await source.news.list())[1].reactions[1].mine).toBe(true);
  });
});
