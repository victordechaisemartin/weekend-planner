import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoSource, STORAGE_KEY } from "./source";
import type { KeyValueStorage } from "./store";

const MOMENTS = ["day-0-evening", "day-1-midday", "day-1-evening", "day-2-midday"];
const NOW = new Date("2027-06-01T12:00:00Z");
const START = "2027-06-18T19:00:00+02:00";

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
  createDemoSource({ storage, language: "fr", moments: MOMENTS, startsAt: START, now: () => NOW, ...over });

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

describe("demo cars", () => {
  const place = (address: string) => ({ address, lat: 47, lng: 2 });
  const draft = {
    seats: 1, from: place(" Lille "), stops: [place("Arras")],
    departsAt: "2027-06-18T08:00:00+02:00", note: " Salut ",
  };
  const car = async (source: ReturnType<typeof open>["source"], id: string) =>
    (await source.cars.list()).find((c) => c.id === id)!;

  it("lists the first to leave first, with names", async () => {
    const list = await open().source.cars.list();
    expect(list.map((c) => c.driver.name)).toEqual(["Emma", "Hugo", "Chloé"]);
    expect(list[2].passengers.map((p) => p.name)).toEqual(["Alix", "Dorian", "Gaëlle"]);
    expect(list.every((c) => Date.parse(c.departsAt) < Date.parse(START))).toBe(true);
  });

  it("gives a seat once, and takes it back", async () => {
    const { source } = open();
    await source.cars.join("car-emma");
    await source.cars.join("car-emma");
    expect((await car(source, "car-emma")).passengers.map((p) => p.name)).toEqual(["Farid", "Basile"]);
    await source.cars.leave("car-emma", "basile");
    expect((await car(source, "car-emma")).passengers).toHaveLength(1);
  });

  it("refuses a full car, your own car and one that is gone", async () => {
    const { source } = open();
    await expect(source.cars.join("car-chloe")).rejects.toMatchObject({ code: "car_full" });
    await expect(source.cars.join("nope")).rejects.toMatchObject({ code: "not_found" });
    await source.cars.add(draft);
    const mine = (await source.cars.list()).find((c) => c.driver.id === "basile")!;
    await expect(source.cars.join(mine.id)).rejects.toMatchObject({ code: "not_allowed" });
  });

  it("saves a tidy car for whoever adds it", async () => {
    const { source } = open();
    await source.cars.add(draft);
    const mine = (await source.cars.list())[0];
    expect(mine).toMatchObject({
      driver: { name: "Basile" }, seats: 1, from: place("Lille"), stops: [place("Arras")],
      departsAt: "2027-06-18T06:00:00.000Z", note: "Salut", passengers: [],
    });
    await source.cars.update(mine.id, { ...draft, seats: 5, note: "" });
    expect(await car(source, mine.id)).toMatchObject({ seats: 5, note: "" });
  });

  it.each([
    ["no address", { from: place("  ") }],
    ["no seat", { seats: 0 }],
    ["half a seat", { seats: 1.5 }],
    ["no date", { departsAt: "soon" }],
    ["too many stops", { stops: Array(6).fill(place("Arras")) }],
    ["an endless note", { note: "x".repeat(201) }],
  ])("refuses %s", async (_, change) => {
    await expect(open().source.cars.add({ ...draft, ...change })).rejects.toMatchObject({ code: "invalid" });
  });

  it("lets only the driver and admins change a car", async () => {
    const { source, controls } = open();
    const refused = { code: "not_allowed" };
    await expect(source.cars.update("car-emma", draft)).rejects.toMatchObject(refused);
    await expect(source.cars.remove("car-emma")).rejects.toMatchObject(refused);
    await expect(source.cars.leave("car-emma", "farid")).rejects.toMatchObject(refused);
    controls.setPersona("admin");
    await expect(source.cars.update("car-chloe", { ...draft, seats: 2 })).rejects.toMatchObject({ code: "too_many_passengers" });
    await source.cars.leave("car-chloe", "gaelle");
    await source.cars.update("car-chloe", { ...draft, seats: 2 });
    expect(await car(source, "car-chloe")).toMatchObject({ seats: 2, driver: { name: "Chloé" } });
    await source.cars.remove("car-chloe");
    expect(await source.news.counts()).toEqual({ guests: 12, cars: 2, freeSeats: 4 });
  });
});

describe("demo bikes", () => {
  const draft = { from: { address: "Bourges", lat: null, lng: null }, departsAt: null, model: " Tandem ", note: "" };

  it("belong to their rider, and admins can help", async () => {
    const { source, controls } = open();
    await source.bikes.add(draft);
    const [jules, mine] = await source.bikes.list();
    expect(mine).toMatchObject({ rider: { name: "Basile" }, model: "Tandem", departsAt: null });
    await expect(source.bikes.remove(jules.id)).rejects.toMatchObject({ code: "not_allowed" });
    await expect(source.bikes.update(jules.id, draft)).rejects.toMatchObject({ code: "not_allowed" });
    await source.bikes.update(mine.id, { ...draft, note: "Lentement" });
    controls.setPersona("admin");
    expect((await source.bikes.list())[1].note).toBe("Lentement");
    await source.bikes.remove(jules.id);
    expect(await source.bikes.list()).toHaveLength(1);
  });
});

describe("demo sleeping places", () => {
  const draft = { name: " Ma tente ", kind: "tent", capacity: 2 } as const;
  const where = async (source: ReturnType<typeof open>["source"], name: string) =>
    (await source.sleeping.list())
      .filter((p) => p.sleepers.some((s) => s.name === name))
      .map((p) => p.name);

  it("lists them by kind, with the host first and who snores", async () => {
    const list = await open().source.sleeping.list();
    expect(list.map((p) => p.kind)).toEqual(["tent", "tent", "van", "room"]);
    const palace = list.find((p) => p.id === "tent-chloe")!;
    expect(palace.sleepers.map((s) => s.name)).toEqual(["Chloé", "Gaëlle", "Inès"]);
    expect(list.find((p) => p.kind === "van")!.sleepers[0]).toEqual({ id: "hugo", name: "Hugo", snores: true });
  });

  it("gives one bed per person: taking another frees the first", async () => {
    const { source } = open();
    await source.sleeping.join("tent-chloe");
    await source.sleeping.join("tent-chloe");
    expect(await where(source, "Basile")).toEqual(["Le Palais Lavande"]);
    await source.sleeping.join("room-alix");
    expect(await where(source, "Basile")).toEqual(["La chambre du haut"]);
    await source.sleeping.leave("room-alix", "basile");
    expect(await where(source, "Basile")).toEqual([]);
  });

  it("keeps your bed when the one you want is taken", async () => {
    const { source } = open();
    await source.sleeping.join("tent-chloe");
    await expect(source.sleeping.join("van-hugo")).rejects.toMatchObject({ code: "place_full" });
    await expect(source.sleeping.join("nope")).rejects.toMatchObject({ code: "not_found" });
    expect(await where(source, "Basile")).toEqual(["Le Palais Lavande"]);
  });

  it("moves the host in only if they say so", async () => {
    const { source } = open();
    await source.sleeping.join("tent-chloe");
    await source.sleeping.add(draft, false);
    expect(await where(source, "Basile")).toEqual(["Le Palais Lavande"]);
    await source.sleeping.add({ ...draft, name: "L'autre" }, true);
    expect(await where(source, "Basile")).toEqual(["L'autre"]);
    expect((await source.sleeping.list()).find((p) => p.name === "Ma tente")).toMatchObject({
      host: { name: "Basile" }, capacity: 2, sleepers: [],
    });
  });

  it("keeps rooms for admins", async () => {
    const { source, controls } = open();
    const room = { ...draft, kind: "room" } as const;
    await expect(source.sleeping.add(room, false)).rejects.toMatchObject({ code: "not_allowed" });
    await source.sleeping.add(draft, true);
    const mine = (await source.sleeping.list()).find((p) => p.host.id === "basile")!;
    await expect(source.sleeping.update(mine.id, room)).rejects.toMatchObject({ code: "not_allowed" });
    controls.setPersona("admin");
    await source.sleeping.update(mine.id, room);
    expect((await source.sleeping.list()).filter((p) => p.kind === "room")).toHaveLength(2);
  });

  it("lets only the host and admins change a place", async () => {
    const { source, controls } = open();
    const refused = { code: "not_allowed" };
    await expect(source.sleeping.update("tent-chloe", draft)).rejects.toMatchObject(refused);
    await expect(source.sleeping.remove("tent-chloe")).rejects.toMatchObject(refused);
    await expect(source.sleeping.leave("tent-chloe", "ines")).rejects.toMatchObject(refused);
    controls.setPersona("admin");
    await expect(source.sleeping.update("tent-chloe", draft)).rejects.toMatchObject({ code: "too_many_guests" });
    await source.sleeping.leave("tent-chloe", "ines");
    await source.sleeping.update("tent-chloe", draft);
    await source.sleeping.remove("tent-chloe");
    expect(await where(source, "Chloé")).toEqual([]);
  });

  it.each([{ name: "  " }, { name: "x".repeat(41) }, { capacity: 0 }, { capacity: 2.5 }])(
    "refuses %o",
    async (change) => {
      await expect(open().source.sleeping.add({ ...draft, ...change }, true)).rejects.toMatchObject({ code: "invalid" });
    }
  );
});

describe("demo line-up", () => {
  const draft = { name: " DJ Test ", alias: "", style: " Rock ", revealed: false };
  const photo = (type: string, size = 4) => new Blob([new Uint8Array(size)], { type });

  it("shows a hidden artist to admins only", async () => {
    const { source, controls } = open();
    const secret = { id: "lavender", name: "", alias: "", style: "", photo: null, revealed: false };
    expect((await source.lineup.list()).at(-1)).toEqual(secret);
    expect(JSON.stringify(await source.lineup.list())).not.toContain("Lavande");
    controls.setPersona("admin");
    expect((await source.lineup.list()).at(-1)!.name).toBe("Lady Lavande");
    await source.lineup.setRevealed("lavender", true);
    controls.setPersona("guest");
    expect((await source.lineup.list()).at(-1)!.photo).toBe("/artists/lavender.svg");
  });

  it("is changed by admins only", async () => {
    const { lineup } = open().source;
    const refused = { code: "not_allowed" };
    await expect(lineup.add(draft)).rejects.toMatchObject(refused);
    await expect(lineup.update("daisy", draft)).rejects.toMatchObject(refused);
    await expect(lineup.setRevealed("lavender", true)).rejects.toMatchObject(refused);
    await expect(lineup.move("daisy", 1)).rejects.toMatchObject(refused);
    await expect(lineup.remove("daisy")).rejects.toMatchObject(refused);
  });

  it("adds, changes the photo, moves and removes", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    const find = async (name: string) => (await source.lineup.list()).find((a) => a.name === name)!;
    await source.lineup.add({ ...draft, photo: photo("image/png") });
    const added = await find("DJ Test");
    expect(added).toMatchObject({ style: "Rock", photo: "data:image/png;base64,AAAAAA==" });
    await source.lineup.update(added.id, { ...draft, style: "Jazz" });
    expect(await find("DJ Test")).toMatchObject({ style: "Jazz", photo: added.photo });
    await source.lineup.update(added.id, { ...draft, photo: null });
    expect((await find("DJ Test")).photo).toBeNull();

    const names = async () => (await source.lineup.list()).map((a) => a.id);
    await source.lineup.move("sunflower", -1);
    expect((await names()).slice(0, 2)).toEqual(["sunflower", "daisy"]);
    await source.lineup.move("sunflower", -1);
    expect((await names())[0]).toBe("sunflower");
    await source.lineup.remove("sunflower");
    expect(await names()).not.toContain("sunflower");
    await expect(source.lineup.remove("sunflower")).rejects.toMatchObject({ code: "not_found" });
  });

  it("refuses files that are not pictures, or far too large", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    for (const bad of [photo("image/svg+xml"), photo("text/html"), photo("image/png", 6_000_000)]) {
      await expect(source.lineup.add({ ...draft, photo: bad })).rejects.toMatchObject({ code: "bad_photo" });
    }
    await expect(source.lineup.add({ ...draft, name: " " })).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("demo planning", () => {
  it("is empty for guests while it is hidden", async () => {
    const { source, controls } = open();
    expect((await source.planning.get()).activities.length).toBe(14);
    await expect(source.planning.setVisible(false)).rejects.toMatchObject({ code: "not_allowed" });
    controls.setPersona("admin");
    await source.planning.setVisible(false);
    expect((await source.planning.get()).activities.length).toBe(14);
    controls.setPersona("guest");
    expect(await source.planning.get()).toEqual({ visible: false, activities: [] });
  });

  it("is changed by admins only, and stays in order", async () => {
    const { source, controls } = open();
    const draft = { day: 0, time: " 18h30 ", name: " Discours " };
    await expect(source.planning.add(draft)).rejects.toMatchObject({ code: "not_allowed" });
    await expect(source.planning.remove("day-0-0")).rejects.toMatchObject({ code: "not_allowed" });
    controls.setPersona("admin");
    await source.planning.add(draft);
    const [, second] = (await source.planning.get()).activities;
    expect(second).toMatchObject({ time: "18h30", name: "Discours" });
    await source.planning.update(second.id, { ...draft, day: 2, time: "" });
    expect((await source.planning.get()).activities.at(-1)!.id).toBe(second.id);
    await source.planning.remove(second.id);
    await expect(source.planning.update(second.id, draft)).rejects.toMatchObject({ code: "not_found" });
    await expect(source.planning.add({ ...draft, name: "" })).rejects.toMatchObject({ code: "invalid" });
    await expect(source.planning.add({ ...draft, day: 14 })).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("demo scores", () => {
  const points = { teamId: "roses", categoryId: "relay", points: 5, description: " Bravo " };

  it("add up, with the latest first", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await source.scores.add(points);
    const { entries } = await source.scores.get();
    expect(entries[0]).toMatchObject({ teamId: "roses", points: 5, description: "Bravo" });
    await source.scores.add({ ...points, points: -3 });
    await source.scores.remove(entries[0].id);
    expect((await source.scores.get()).entries).toHaveLength(entries.length);
  });

  it.each([0, 1.5, 1001, NaN])("refuse %s points", async (n) => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await expect(source.scores.add({ ...points, points: n })).rejects.toMatchObject({ code: "invalid" });
  });

  it("stay with the admins while the page is closed", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await source.scores.setVisible(false);
    expect((await source.scores.get()).entries).not.toEqual([]);
    controls.setPersona("guest");
    expect(await source.scores.get()).toMatchObject({ visible: false, entries: [] });
    expect(await source.tournament.get()).toEqual({ pairs: [], matches: [] });
    expect(await source.bingo.list()).toEqual([]);
  });

  it("are changed by admins only", async () => {
    const { scores, teams, categories, tournament, bingo } = open().source;
    const team = { name: "X", color: "blue", emoji: "" } as const;
    const category = { label: "X", emoji: "", presets: [1] };
    const pair = { name: "X", teamId: "roses", pool: "A" };
    const match = { pair1Id: "pair-A0", pair2Id: "pair-A1", score1: 1, score2: 0, round: "pool", completed: true } as const;
    const square = { position: 0, label: "X", difficulty: "easy", isBonus: false } as const;
    const tries = [
      () => scores.setVisible(false), () => scores.add(points), () => scores.remove("entry-0"),
      () => teams.add(team), () => teams.update("roses", team), () => teams.remove("roses"),
      () => categories.add(category), () => categories.update("flag", category), () => categories.remove("flag"),
      () => tournament.addPair(pair), () => tournament.updatePair("pair-A0", pair), () => tournament.removePair("pair-A0"),
      () => tournament.addMatch(match), () => tournament.updateMatch("pool-pair-A0-pair-A1", match),
      () => tournament.removeMatch("pool-pair-A0-pair-A1"), () => bingo.save([square]), () => bingo.clear(0),
    ];
    for (const attempt of tries) await expect(attempt()).rejects.toMatchObject({ code: "not_allowed" });
  });

  it("go with their team, like its pairs and matches", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await source.teams.remove("roses");
    const { teams, entries } = await source.scores.get();
    expect(teams).toHaveLength(3);
    expect(entries.some((e) => e.teamId === "roses")).toBe(false);
    const { pairs, matches } = await source.tournament.get();
    expect(pairs).toHaveLength(6);
    expect(matches.every((m) => pairs.some((p) => p.id === m.pair1Id) && pairs.some((p) => p.id === m.pair2Id))).toBe(true);
  });

  it("keep a category that has points", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await expect(source.categories.remove("flag")).rejects.toMatchObject({ code: "in_use" });
    await source.categories.add({ label: "Sac", emoji: "", presets: [10, 5, 5] });
    const added = (await source.scores.get()).categories.at(-1)!;
    expect(added.presets).toEqual([5, 10]);
    await source.categories.remove(added.id);
  });
});

describe("demo tournament", () => {
  const match = { pair1Id: "pair-A0", pair2Id: "pair-B1", score1: 10, score2: 9, round: "final", completed: true } as const;

  it("needs a winner in the knockout, and two different pairs", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    const { addMatch } = source.tournament;
    await expect(addMatch({ ...match, score2: 10 })).rejects.toMatchObject({ code: "needs_winner" });
    await expect(addMatch({ ...match, pair2Id: "pair-A0" })).rejects.toMatchObject({ code: "invalid" });
    await expect(addMatch({ ...match, score1: -1 })).rejects.toMatchObject({ code: "invalid" });
    await expect(addMatch({ ...match, pair2Id: "nobody" })).rejects.toMatchObject({ code: "not_found" });
    await addMatch({ ...match, completed: false });
    expect((await source.tournament.get()).matches.at(-1)).toMatchObject({ completed: false, score1: 0, score2: 0 });
    await addMatch({ ...match, round: "pool", score1: 9 });
  });

  it("removes the matches of a pair that leaves", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await source.tournament.removePair("pair-A0");
    expect((await source.tournament.get()).matches).toHaveLength(14 - 4);
  });
});

describe("demo bingo", () => {
  it("fills, changes and empties squares", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    await source.bingo.clear(3);
    expect(await source.bingo.list()).toHaveLength(24);
    await source.bingo.save([{ position: 3, label: " Nouveau ", difficulty: "hard", isBonus: false }]);
    expect((await source.bingo.list())[3]).toMatchObject({ position: 3, label: "Nouveau" });
    await expect(source.bingo.save([{ position: 25, label: "X", difficulty: "easy", isBonus: false }])).rejects.toMatchObject({ code: "invalid" });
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

  it("starts again once the demo has moved to a later date", async () => {
    await open().source.cars.join("car-emma");
    const later = open({ startsAt: "2027-07-09T19:00:00+02:00" });
    const [emma] = await later.source.cars.list();
    expect(emma.passengers).toHaveLength(1);
    expect(emma.departsAt).toBe("2027-07-09T09:00:00.000Z");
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

describe("demo site map", () => {
  const pin = { name: " Bar ", emoji: "", x: 0.2, y: 1, color: "#F9E2AE", highlighted: false };

  it("shows the example to everyone, but only admins change it", async () => {
    const { source } = open();
    const { picture, pins } = await source.siteMap.get();
    expect(picture).toEqual({ url: "/site-map.svg", width: 9355, height: 6616 });
    expect(pins.map((p) => p.name)).toContain("Scène");
    const refused = { code: "not_allowed" };
    await expect(source.siteMap.setPicture(null)).rejects.toMatchObject(refused);
    await expect(source.siteMap.addPin(pin)).rejects.toMatchObject(refused);
    await expect(source.siteMap.updatePin("stage", pin)).rejects.toMatchObject(refused);
    await expect(source.siteMap.removePin("stage")).rejects.toMatchObject(refused);
  });

  it("lets an admin place, move and remove pins", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    const bar = async () => (await source.siteMap.get()).pins.find((p) => p.name === "Bar");
    await source.siteMap.addPin(pin);
    const added = (await bar())!;
    expect(added).toMatchObject({ emoji: "📍", x: 0.2, y: 1 });
    await source.siteMap.updatePin(added.id, { ...added, x: 0.7 });
    expect(await bar()).toMatchObject({ id: added.id, x: 0.7 });
    await source.siteMap.removePin(added.id);
    expect(await bar()).toBeUndefined();
    await expect(source.siteMap.removePin(added.id)).rejects.toMatchObject({ code: "not_found" });
    await expect(source.siteMap.addPin({ ...pin, x: 1.2 })).rejects.toMatchObject({ code: "invalid" });
    await expect(source.siteMap.addPin({ ...pin, y: NaN })).rejects.toMatchObject({ code: "invalid" });
  });

  it("keeps the pins when the picture changes or goes", async () => {
    const { source, controls } = open();
    controls.setPersona("admin");
    const file = new Blob(["x"], { type: "image/webp" });
    await source.siteMap.setPicture({ file, width: 3, height: 2 });
    expect((await source.siteMap.get()).picture).toEqual({ url: "data:image/webp;base64,eA==", width: 3, height: 2 });
    await source.siteMap.setPicture(null);
    expect(await source.siteMap.get()).toMatchObject({ picture: null, pins: { length: 6 } });
  });
});
