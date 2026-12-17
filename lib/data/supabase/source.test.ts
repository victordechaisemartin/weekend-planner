import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createSupabaseSource } from "./source";

// Checks the requests sent to Supabase and how its answers are read. It does
// not replace a run against a real project.

type Reply = { status?: number; body?: unknown; headers?: Record<string, string> };

function open(reply: (path: string, method: string) => Reply, userId: string | null = "me") {
  const calls: { method: string; path: string; body: unknown }[] = [];
  const client = createClient("http://supabase.test", "publishable-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input));
        const method = init?.method ?? "GET";
        const path = decodeURIComponent(
          url.pathname.replace(/^\/(rest|auth)\/v1\//, "") + url.search
        ).replace(/\+/g, " ");
        const sent =
          init?.body instanceof FormData ? "a file" : init?.body && JSON.parse(String(init.body));
        calls.push({ method, path, body: sent || undefined });
        const { status = 200, body = [], headers } = reply(path, method);
        return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
      },
    },
  });
  vi.spyOn(client.auth, "getSession").mockResolvedValue({
    data: { session: userId ? { user: { id: userId } } : null },
    error: null,
  } as never);
  return { source: createSupabaseSource(client), calls };
}

describe("supabase news", () => {
  it("reads posts with their reactions", async () => {
    const { source, calls } = open(() => ({
      body: [{
        id: "1", message: "Hi", pinned: true, created_at: "2027-06-01T10:00:00Z",
        announcement_reactions: [{ emoji: "🌸", guest_id: "me" }, { emoji: "🌸", guest_id: "x" }],
      }],
    }));
    const [post] = await source.news.list();
    expect(post).toMatchObject({ id: "1", createdAt: "2027-06-01T10:00:00Z" });
    expect(post.reactions[0]).toEqual({ emoji: "🌸", count: 2, mine: true });
    expect(calls[0].path).toContain("announcement_reactions(emoji,guest_id)");
    expect(calls[0].path).toContain("order=pinned.desc,created_at.desc");
  });

  it("counts free seats car by car", async () => {
    const { source } = open((path) =>
      path.startsWith("guests")
        ? { headers: { "content-range": "0-11/12" } }
        : { body: [{ seats: 3, car_passengers: [{ guest_id: "a" }] }, { seats: 1, car_passengers: [{ guest_id: "b" }] }] }
    );
    expect(await source.news.counts()).toEqual({ guests: 12, cars: 2, freeSeats: 2 });
  });

  it("reports a change that the rules silently ignored", async () => {
    const { source } = open(() => ({ body: [] }));
    await expect(source.news.update("1", { pinned: true })).rejects.toMatchObject({ code: "not_allowed" });
    await expect(source.news.remove("1")).rejects.toMatchObject({ code: "not_allowed" });
  });

  it("only sends the fields that change", async () => {
    const { source, calls } = open(() => ({ body: [{ id: "1" }] }));
    await source.news.update("1", { pinned: false });
    expect(calls[0]).toMatchObject({ method: "PATCH", body: { pinned: false } });
    expect(calls[0].path).toContain("id=eq.1");
  });

  it("reacts as the signed-in guest and ignores a double tap", async () => {
    const { source, calls } = open((_, method) =>
      method === "POST" ? { status: 409, body: { code: "23505", message: "duplicate" } } : { status: 204 }
    );
    await source.news.react("1", "🎉", true);
    expect(calls[0].body).toEqual({ announcement_id: "1", guest_id: "me", emoji: "🎉" });
    await source.news.react("1", "🎉", false);
    expect(calls[1].method).toBe("DELETE");
    for (const part of ["announcement_id=eq.1", "guest_id=eq.me", "emoji=eq.🎉"]) {
      expect(calls[1].path).toContain(part);
    }
  });

  it("turns database errors into ones the screens understand", async () => {
    const { source } = open(() => ({ status: 403, body: { code: "42501", message: "row-level security" } }));
    await expect(source.news.create({ message: "Hi", pinned: false })).rejects.toMatchObject({ code: "not_allowed" });
  });
});

describe("supabase cars", () => {
  const row = {
    id: "1", seats: 2, address: "Lyon", lat: 45.7, lng: 4.8, departs_at: "2027-06-18T08:00:00+00:00",
    note: null, stops: [{ address: "Nevers", lat: null, lng: null }],
    driver: { id: "a", name: "Alix" }, car_passengers: [{ guests: { id: "b", name: "Bea" } }],
  };
  const draft = {
    seats: 2, from: { address: " Lyon ", lat: 45.7, lng: 4.8 }, stops: [],
    departsAt: "2027-06-18T10:00:00+02:00", note: "",
  };

  it("reads cars with their driver and passengers", async () => {
    const { source, calls } = open(() => ({ body: [row] }));
    expect(await source.cars.list()).toEqual([{
      id: "1", seats: 2, from: { address: "Lyon", lat: 45.7, lng: 4.8 }, stops: row.stops, note: "",
      departsAt: row.departs_at, driver: row.driver, passengers: [{ id: "b", name: "Bea" }],
    }]);
    expect(calls[0].path).toContain("driver:guests!driver_id(id,name)");
    expect(calls[0].path).toContain("car_passengers.order=joined_at.asc");
  });

  it("adds a car for the signed-in guest, with the columns of the database", async () => {
    const { source, calls } = open(() => ({ status: 201 }));
    await source.cars.add(draft);
    expect(calls[0].body).toEqual({
      driver_id: "me", seats: 2, address: "Lyon", lat: 45.7, lng: 4.8,
      departs_at: "2027-06-18T08:00:00.000Z", note: null, stops: [],
    });
  });

  it("never changes who drives", async () => {
    const { source, calls } = open(() => ({ body: [{ id: "1" }] }));
    await source.cars.update("1", draft);
    expect(calls[0]).toMatchObject({ method: "PATCH" });
    expect(calls[0].body).not.toHaveProperty("driver_id");
  });

  it.each([
    ["P0001", "car_full", "car_full"],
    ["P0001", "driver_cannot_join", "not_allowed"],
    ["P0001", "something else", "failed"],
    ["23503", "no such car", "not_found"],
  ])("explains why someone cannot get in: %s %s", async (code, message, expected) => {
    const { source } = open(() => ({ status: 400, body: { code, message } }));
    await expect(source.cars.join("1")).rejects.toMatchObject({ code: expected });
  });

  it("tells a forbidden change from a car that is gone", async () => {
    const left = (range: string) =>
      open((_, method) => (method === "HEAD" ? { headers: { "content-range": range } } : { body: [] })).source;
    await expect(left("*/1").cars.remove("1")).rejects.toMatchObject({ code: "not_allowed" });
    await expect(left("*/0").cars.update("1", draft)).rejects.toMatchObject({ code: "not_found" });
    await expect(left("*/0").cars.leave("1", "b")).rejects.toMatchObject({ code: "not_found" });
  });

  it("frees one seat in one car", async () => {
    const { source, calls } = open(() => ({ body: [{ guest_id: "b" }] }));
    await source.cars.leave("1", "b");
    expect(calls[0].path).toContain("car_id=eq.1");
    expect(calls[0].path).toContain("guest_id=eq.b");
  });
});

describe("supabase bikes", () => {
  it("reads and adds them", async () => {
    const { source, calls } = open((_, method) =>
      method === "POST"
        ? { status: 201 }
        : { body: [{ id: "1", address: null, lat: null, lng: null, departs_at: null, bike_model: null, note: "Hi", rider: { id: "b", name: "Bea" } }] }
    );
    expect(await source.bikes.list()).toEqual([
      { id: "1", rider: { id: "b", name: "Bea" }, from: null, departsAt: null, model: "", note: "Hi" },
    ]);
    await source.bikes.add({ from: { address: "Lyon", lat: null, lng: null }, departsAt: null, model: "Tandem", note: "" });
    expect(calls[1].body).toEqual({
      rider_id: "me", address: "Lyon", lat: null, lng: null, departs_at: null, bike_model: "Tandem", note: null,
    });
  });
});

describe("supabase sleeping places", () => {
  const draft = { name: " Palace ", kind: "tent", capacity: 3 } as const;

  it("reads places with the host first", async () => {
    const { source, calls } = open(() => ({
      body: [{
        id: "1", name: "Palace", kind: "tent", capacity: 3, host: { id: "z", name: "Zoé" },
        sleeping_guests: [
          { guests: { id: "a", name: "Alix", snores: true } }, { guests: { id: "z", name: "Zoé", snores: false } },
        ],
      }],
    }));
    const [place] = await source.sleeping.list();
    expect(place.sleepers.map((s) => s.name)).toEqual(["Zoé", "Alix"]);
    expect(calls[0].path).toContain("host:guests!host_id(id,name)");
  });

  it("takes the new bed before leaving the old one", async () => {
    const { source, calls } = open((_, method) => ({ status: method === "POST" ? 201 : 204 }));
    await source.sleeping.join("2");
    expect(calls.map((c) => c.method)).toEqual(["POST", "DELETE"]);
    expect(calls[0].body).toEqual({ place_id: "2", guest_id: "me" });
    expect(calls[1].path).toContain("guest_id=eq.me");
    expect(calls[1].path).toContain("place_id=neq.2");
  });

  it("leaves nothing when the new place is full", async () => {
    const { source, calls } = open(() => ({ status: 400, body: { code: "P0001", message: "place_full" } }));
    await expect(source.sleeping.join("2")).rejects.toMatchObject({ code: "place_full" });
    expect(calls).toHaveLength(1);
  });

  it("frees the host's old bed only if they sleep in the new place", async () => {
    const staying = open(() => ({ status: 201, body: { id: "9" } }));
    await staying.source.sleeping.add(draft, false);
    expect(staying.calls).toHaveLength(1);
    expect(staying.calls[0].body).toEqual({
      host_id: "me", host_sleeps_here: false, name: "Palace", kind: "tent", capacity: 3,
    });
    const moving = open(() => ({ status: 201, body: { id: "9" } }));
    await moving.source.sleeping.add(draft, true);
    expect(moving.calls[1]).toMatchObject({ method: "DELETE", path: expect.stringContaining("place_id=neq.9") });
  });

  it("never changes the host, and explains a place that is too small", async () => {
    const { source, calls } = open(() => ({ status: 400, body: { code: "P0001", message: "too_many_guests" } }));
    await expect(source.sleeping.update("1", draft)).rejects.toMatchObject({ code: "too_many_guests" });
    expect(calls[0].body).toEqual({ name: "Palace", kind: "tent", capacity: 3 });
  });
});

describe("supabase line-up", () => {
  const draft = { name: " DJ Test ", alias: "", style: "Rock", revealed: false };
  const photo = new Blob(["x"], { type: "image/webp" });
  const steps = (calls: { method: string; path: string }[]) =>
    calls.map((c) => `${c.method} ${c.path.split("?")[0].replace(/[0-9a-f-]{36}/, "<random>")}`);
  const UPLOAD = "POST /storage/v1/object/photos/artists/<random>.webp";
  const ERASE = "DELETE /storage/v1/object/photos";

  it("reads the line-up through the function that hides names", async () => {
    const { source, calls } = open(() => ({
      body: [
        { id: "1", name: "DJ", alias: "", style: "Rock", photo_path: "artists/a.webp", revealed: true },
        { id: "2", name: null, alias: null, style: null, photo_path: null, revealed: false },
      ],
    }));
    const [shown, secret] = await source.lineup.list();
    expect(shown.photo).toBe("http://supabase.test/storage/v1/object/public/photos/artists/a.webp");
    expect(secret).toEqual({ id: "2", name: "", alias: "", style: "", photo: null, revealed: false });
    expect(calls[0].path).toBe("rpc/lineup");
  });

  it("adds an artist at the end, with the photo under a random name", async () => {
    const { source, calls } = open((path, method) =>
      method === "GET" ? { body: { display_order: 4 } } : path.startsWith("/storage") ? { body: { Key: "k" } } : { status: 201 }
    );
    await source.lineup.add({ ...draft, photo });
    expect(steps(calls)).toEqual(["GET artists", UPLOAD, "POST artists"]);
    expect(calls[2].body).toEqual({
      name: "DJ Test", alias: "", style: "Rock", revealed: false, display_order: 5,
      photo_path: expect.stringMatching(/^artists\/[0-9a-f-]{36}\.webp$/),
    });
  });

  it("deletes the uploaded photo when the artist cannot be saved", async () => {
    const { source, calls } = open((path, method) =>
      method === "GET" ? { body: { display_order: 0 } }
      : path.startsWith("/storage") ? { body: { Key: "k" } }
      : { status: 403, body: { code: "42501", message: "row-level security" } }
    );
    await expect(source.lineup.add({ ...draft, photo })).rejects.toMatchObject({ code: "not_allowed" });
    expect(steps(calls).at(-1)).toBe(ERASE);
  });

  it("keeps the photo unless told otherwise, and erases the one it replaces", async () => {
    const reply = (path: string, method: string) =>
      method === "GET" ? { body: { photo_path: "artists/old.webp" } }
      : path.startsWith("/storage") ? { body: { Key: "k" } }
      : { body: [{ id: "1" }] };
    const same = open(reply);
    await same.source.lineup.update("1", draft);
    expect(steps(same.calls)).toEqual(["PATCH artists"]);
    expect(same.calls[0].body).not.toHaveProperty("photo_path");

    const other = open(reply);
    await other.source.lineup.update("1", { ...draft, photo });
    expect(steps(other.calls)).toEqual(["GET artists", UPLOAD, "PATCH artists", ERASE]);
    expect(other.calls[3].body).toEqual({ prefixes: ["artists/old.webp"] });

    const none = open(reply);
    await none.source.lineup.update("1", { ...draft, photo: null });
    expect(none.calls[1].body).toMatchObject({ photo_path: null });

    const gone = open(reply);
    await gone.source.lineup.remove("1");
    expect(steps(gone.calls)).toEqual(["GET artists", "DELETE artists", ERASE]);
  });

  it("moves an artist by renumbering only what changed", async () => {
    const { source, calls } = open((_, method) => ({
      body: method === "GET"
        ? [{ id: "a", display_order: 0 }, { id: "b", display_order: 1 }, { id: "c", display_order: 2 }]
        : [{ id: "x" }],
    }));
    await source.lineup.move("c", -1);
    expect(calls.slice(1).map((c) => [c.path.match(/id=eq\.(\w)/)![1], c.body])).toEqual([
      ["c", { display_order: 1 }], ["b", { display_order: 2 }],
    ]);
  });
});

describe("supabase planning", () => {
  it("reads whether it is shown, and the activities in order", async () => {
    const { source, calls } = open((path) =>
      path.startsWith("visibility")
        ? { body: { visible: true } }
        : { body: [{ id: "2", day: 1, time: "12h", name: "B" }, { id: "1", day: 0, time: "", name: "A" }] }
    );
    const { visible, activities } = await source.planning.get();
    expect(visible).toBe(true);
    expect(activities.map((a) => a.name)).toEqual(["A", "B"]);
    expect(calls.map((c) => c.path).join()).toContain("day:day_index,time:time_label,name:activity");
  });

  it("writes the columns of the database, and notices a refusal", async () => {
    const { source, calls } = open((_, method) => (method === "POST" ? { status: 201 } : { body: [] }));
    await source.planning.add({ day: 1, time: " 18h ", name: " Yoga " });
    expect(calls[0].body).toEqual({ day_index: 1, time_label: "18h", activity: "Yoga" });
    await expect(source.planning.setVisible(true)).rejects.toMatchObject({ code: "not_allowed" });
  });
});

describe("supabase scores", () => {
  it("reads teams, categories and entries with the names of the app", async () => {
    const { source, calls } = open((path) => {
      if (path.startsWith("visibility")) return { body: { visible: false } };
      if (path.startsWith("teams")) return { body: [{ id: "t", name: "Reds", color: "red", emoji: "🌹" }] };
      if (path.startsWith("score_categories")) return { body: [{ id: "c", label: "Quiz", emoji: "", presets: [1] }] };
      return { body: [{ id: "e", teamId: "t", categoryId: "c", points: 5, description: null, createdAt: "2027-06-18T08:00:00Z" }] };
    });
    const scores = await source.scores.get();
    expect(scores).toMatchObject({ visible: false, teams: [{ name: "Reds" }], entries: [{ points: 5, description: "" }] });
    const paths = calls.map((c) => c.path).join(" ");
    expect(paths).toContain("feature=eq.scores");
    expect(paths).toContain("presets:point_presets");
    expect(paths).toContain("teamId:team_id,categoryId:category_id");
  });

  it("signs the points that an admin gives", async () => {
    const { source, calls } = open(() => ({ status: 201 }));
    await source.scores.add({ teamId: "t", categoryId: "c", points: -2, description: "" });
    expect(calls[0].body).toEqual({ team_id: "t", category_id: "c", points: -2, description: null, added_by: "me" });
  });

  it("puts a new team and category last", async () => {
    const { source, calls } = open((_, method) => (method === "GET" ? { body: { sort_order: 3 } } : { status: 201 }));
    await source.teams.add({ name: " Blues ", color: "blue", emoji: "🐟" });
    await source.categories.add({ label: "Quiz", emoji: "", presets: [5, 1] });
    expect(calls[1].body).toEqual({ name: "Blues", color: "blue", emoji: "🐟", sort_order: 4 });
    expect(calls[3].body).toEqual({ label: "Quiz", emoji: "", point_presets: [1, 5], sort_order: 4 });
  });

  it.each([
    ['update or delete on table "score_categories" violates foreign key constraint', "in_use"],
    ['insert or update on table "score_entries" violates foreign key constraint', "not_found"],
  ])("explains a broken link: %s", async (message, code) => {
    const { source } = open(() => ({ status: 409, body: { code: "23503", message } }));
    await expect(source.categories.remove("c")).rejects.toMatchObject({ code });
  });
});

describe("supabase tournament", () => {
  const match = { pair1Id: "a", pair2Id: "b", score1: 10, score2: 8, round: "pool", completed: true } as const;

  it("takes the pool of a match from its pair", async () => {
    const { source, calls } = open((_, method) => (method === "GET" ? { body: { pool: "C" } } : { status: 201 }));
    await source.tournament.addMatch(match);
    expect(calls[0].path).toContain("id=eq.a");
    expect(calls[1].body).toEqual({ pair1_id: "a", pair2_id: "b", score1: 10, score2: 8, round: "pool", completed: true, pool: "C" });
    await source.tournament.addMatch({ ...match, round: "final" });
    expect(calls[2]).toMatchObject({ method: "POST", body: { pool: null } });
  });

  it("sends nothing for a draw in the knockout", async () => {
    const { source, calls } = open(() => ({ status: 201 }));
    await expect(source.tournament.addMatch({ ...match, round: "semi", score2: 10 })).rejects.toMatchObject({ code: "needs_winner" });
    expect(calls).toEqual([]);
  });

  it("writes pairs with the columns of the database", async () => {
    const { source, calls } = open(() => ({ body: [{ id: "a" }] }));
    await source.tournament.updatePair("a", { name: " Duo ", teamId: "t", pool: null });
    expect(calls[0]).toMatchObject({ method: "PATCH", body: { name: "Duo", team_id: "t", pool: null } });
  });
});

describe("supabase bingo", () => {
  it("replaces squares by their position", async () => {
    const { source, calls } = open((_, method) => (method === "POST" ? { status: 201 } : { status: 204 }));
    await source.bingo.save([{ position: 12, label: " Bonus ", difficulty: "easy", isBonus: true }]);
    expect(calls[0].path).toContain("on_conflict=position");
    expect(calls[0].body).toEqual([{ position: 12, label: "Bonus", difficulty: "easy", is_center: true }]);
    await source.bingo.clear(12);
    expect(calls[1]).toMatchObject({ method: "DELETE", path: "bingo_squares?position=eq.12" });
  });
});

describe("supabase session", () => {
  it("tells signed out, not joined, guest and admin apart", async () => {
    expect(await open(() => ({}), null).source.session.get()).toEqual({ status: "signed-out" });
    expect(await open(() => ({ body: [] })).source.session.get()).toEqual({ status: "not-joined" });
    const guest = open((path) => ({ body: path.startsWith("guests") ? [{ id: "me", name: "Bea" }] : [] }));
    expect(await guest.source.session.get()).toEqual({
      status: "ready", guest: { id: "me", name: "Bea" }, isAdmin: false,
    });
    const admin = open((path) => ({
      body: path.startsWith("guests") ? [{ id: "me", name: "Bea" }] : [{ guest_id: "me" }],
    }));
    expect(await admin.source.session.get()).toMatchObject({ isAdmin: true });
  });
});

describe("supabase profile", () => {
  const row = {
    name: "Bea", diets: ["no-pork"], beer_level: 1, wine_level: 0, spirits_level: 2, snores: true,
    attendance: [{ moment: "day-1-midday" }, { moment: "day-0-evening" }],
  };

  it("reads the guest's own answers", async () => {
    const { source, calls } = open(() => ({ body: [row] }));
    expect(await source.profile.get()).toEqual({
      name: "Bea", diets: ["no-pork"], beer: 1, wine: 0, spirits: 2, snores: true,
      moments: ["day-0-evening", "day-1-midday"],
    });
    expect(calls[0].path).toContain("id=eq.me");
  });

  it("saves only the moments that changed", async () => {
    const { source, calls } = open((path, method) => {
      if (method === "PATCH") return { body: [{ id: "me" }] };
      if (method === "GET") return { body: row.attendance };
      return { status: method === "POST" ? 201 : 204 };
    });
    await source.profile.save({
      name: "Bea", diets: [], beer: 1, wine: 0, spirits: 2, snores: true,
      moments: ["day-1-midday", "day-2-midday"],
    });
    expect(calls.map((c) => c.method)).toEqual(["PATCH", "GET", "POST", "DELETE"]);
    expect(calls[0].body).toEqual({
      name: "Bea", diets: [], beer_level: 1, wine_level: 0, spirits_level: 2, snores: true,
    });
    expect(calls[2].body).toEqual([{ guest_id: "me", moment: "day-2-midday" }]);
    expect(calls[3].path).toContain("guest_id=eq.me");
    expect(calls[3].path).toContain("day-0-evening");
    expect(calls[3].path).not.toContain("day-1-midday");
  });

  it("stops when the profile itself could not be saved", async () => {
    const { source, calls } = open(() => ({ body: [] }));
    const profile = { name: "Bea", diets: [], beer: 0, wine: 0, spirits: 0, snores: false, moments: [] } as const;
    await expect(
      source.profile.save({ ...profile, diets: [], moments: [] })
    ).rejects.toMatchObject({ code: "not_allowed" });
    expect(calls).toHaveLength(1);
  });
});

describe("supabase account", () => {
  // As the server answers: it repeats the API version that the library asks for.
  const problem = (code: string, status = 400) => () => ({
    status,
    body: { code, message: code },
    headers: { "x-supabase-api-version": "2024-01-01" },
  });

  it.each([
    ["invalid_credentials", "bad_login"],
    ["email_not_confirmed", "not_confirmed"],
    ["over_request_rate_limit", "too_many"],
    ["something_new", "failed"],
  ])("explains a refused sign-in: %s", async (code, expected) => {
    const { source } = open(problem(code));
    await expect(source.account!.signIn("a@example.com", "x")).rejects.toMatchObject({ code: expected });
  });

  it("creates an account, with or without an email to confirm", async () => {
    const user = { id: "me", identities: [{}] };
    const { source, calls } = open(() => ({ body: user }));
    expect(await source.account!.signUp(" Bea@Example.com ", "long-enough")).toBe("check-email");
    expect(calls[0]).toMatchObject({ path: expect.stringMatching(/^signup/), body: { email: "bea@example.com" } });

    const ready = open(() => ({
      body: { access_token: "t", refresh_token: "r", token_type: "bearer", expires_in: 3600, user },
    }));
    expect(await ready.source.account!.signUp("bea@example.com", "long-enough")).toBe("signed-in");
  });

  it("notices an address that is already taken", async () => {
    const hidden = open(() => ({ body: { id: "x", identities: [] } }));
    await expect(hidden.source.account!.signUp("a@example.com", "long-enough")).rejects.toMatchObject({ code: "email_taken" });
    const plain = open(problem("user_already_exists", 422));
    await expect(plain.source.account!.signUp("a@example.com", "long-enough")).rejects.toMatchObject({ code: "email_taken" });
  });

  it("joins with the right code and tells the screens", async () => {
    const { source, calls } = open(() => ({ body: true }));
    const onChange = vi.fn();
    const stop = source.session.subscribe(onChange);
    await source.account!.join("sunny-meadow", "  Bea ");
    expect(calls[0]).toMatchObject({
      path: "rpc/join_weekend", body: { invite_code: "sunny-meadow", guest_name: "Bea" },
    });
    expect(onChange).toHaveBeenCalled();
    stop();
  });

  it("refuses a wrong code", async () => {
    const { source } = open(() => ({ body: false }));
    await expect(source.account!.join("nope", "Bea")).rejects.toMatchObject({ code: "wrong_code" });
  });

  it("never creates an account when someone asks for a code", async () => {
    const { source, calls } = open(() => ({ body: {} }));
    await source.account!.sendCode("a@example.com");
    expect(calls[0]).toMatchObject({ path: expect.stringMatching(/^otp/), body: { create_user: false } });
  });
});

describe("supabase guest list", () => {
  it("reads every answer for the admin pages", async () => {
    const { source, calls } = open(() => ({
      body: [{
        id: "1", name: "Ana", diets: ["lactose"], beer_level: 1, wine_level: 0, spirits_level: 3, snores: true,
        attendance: [{ moment: "day-0-evening" }],
      }],
    }));
    expect(await source.attendance.list()).toEqual([
      { id: "1", name: "Ana", diets: ["lactose"], beer: 1, wine: 0, spirits: 3, snores: true, moments: ["day-0-evening"] },
    ]);
    expect(calls[0].path).toContain("select=id,name,diets,beer_level,wine_level,spirits_level,snores,attendance(moment)");
  });
});

describe("supabase site map", () => {
  const file = new Blob(["x"], { type: "image/webp" });
  const saved = { picture_path: "site-map/old.webp", width: 4, height: 3 };
  const short = (c: { method: string; path: string }) => `${c.method} ${c.path.replace(/[0-9a-f-]{36}/, "<random>").split("?")[0]}`;

  it("reads the picture and its pins", async () => {
    const { source } = open((path) => ({ body: path.startsWith("site_map") ? saved : [{ id: "1", name: "Bar" }] }));
    expect(await source.siteMap.get()).toEqual({
      picture: { url: "http://supabase.test/storage/v1/object/public/photos/site-map/old.webp", width: 4, height: 3 },
      pins: [{ id: "1", name: "Bar" }],
    });
  });

  it("works before an admin has chosen a picture", async () => {
    const { source } = open((path) => ({ body: path.startsWith("site_map") ? null : [] }));
    expect(await source.siteMap.get()).toEqual({ picture: null, pins: [] });
  });

  it("saves a new picture before it deletes the old file", async () => {
    const { source, calls } = open((_, method) => (method === "GET" ? { body: saved } : { body: {} }));
    await source.siteMap.setPicture({ file, width: 40, height: 30 });
    expect(calls.map(short)).toEqual([
      "GET site_map",
      "POST /storage/v1/object/photos/site-map/<random>.webp",
      "POST site_map",
      "DELETE /storage/v1/object/photos",
    ]);
    expect(calls[2].body).toMatchObject({ only_row: true, width: 40, height: 30 });
    expect(calls[3].body).toEqual({ prefixes: ["site-map/old.webp"] });
  });

  it("cleans up after a refusal, and keeps the old picture", async () => {
    const { source, calls } = open((path, method) => {
      if (method === "GET") return { body: saved };
      if (method === "POST" && path.startsWith("site_map")) {
        return { status: 403, body: { code: "42501", message: "row-level security" } };
      }
      return { body: {} };
    });
    await expect(source.siteMap.setPicture({ file, width: 1, height: 1 })).rejects.toMatchObject({ code: "not_allowed" });
    const deleted = calls.filter((c) => c.method === "DELETE").map((c) => JSON.stringify(c.body));
    expect(deleted).toHaveLength(1);
    expect(deleted[0]).not.toContain("old.webp");
  });

  it("does not delete the file when a guest may not remove the picture", async () => {
    const { source, calls } = open((_, method) => ({ body: method === "GET" ? saved : [] }));
    await expect(source.siteMap.setPicture(null)).rejects.toMatchObject({ code: "not_allowed" });
    expect(calls.map(short)).toEqual(["GET site_map", "DELETE site_map"]);
  });

  it("sends a pin with the columns of the database only", async () => {
    const { source, calls } = open(() => ({ status: 201 }));
    const draft = { id: "x", name: " Bar ", emoji: "🍹", x: 0.5, y: 0.25, color: "#F4A7B9", highlighted: true };
    await source.siteMap.addPin(draft);
    expect(calls[0]).toMatchObject({ method: "POST", path: "map_pins" });
    expect(calls[0].body).toEqual({ name: "Bar", emoji: "🍹", x: 0.5, y: 0.25, color: "#F4A7B9", highlighted: true });
  });
});
