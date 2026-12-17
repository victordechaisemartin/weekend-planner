import { describe, expect, it } from "vitest";
import { modeFor } from "./env";
import { weekend } from "../weekend.config";
import { pagesOf, redirectFor } from "./routes";

describe("modeFor", () => {
  it("runs the demo only when no key is set", () => {
    expect(modeFor(undefined, undefined)).toBe("demo");
    expect(modeFor("url", "key")).toBe("real");
    expect(modeFor("url", undefined)).toBe("broken");
    expect(modeFor(undefined, "key")).toBe("broken");
  });
});

describe("redirectFor", () => {
  it("opens the demo without signing in", () => {
    expect(redirectFor("demo", "/announcements", false)).toBeNull();
    expect(redirectFor("demo", "/", false)).toBe("/announcements");
    expect(redirectFor("demo", "/auth", false)).toBe("/announcements");
    expect(redirectFor("demo", "/admin", false)).toBe("/admin/dashboard");
  });
  it("has a joining page only where there are accounts", () => {
    expect(redirectFor("demo", "/join", false)).toBe("/announcements");
    expect(redirectFor("real", "/join", false)).toBe("/auth");
    expect(redirectFor("real", "/join", true)).toBeNull();
  });
  it("sends unknown addresses to the news", () => {
    expect(redirectFor("demo", "/nowhere", false)).toBe("/announcements");
    expect(redirectFor("real", "/admin/nowhere", true)).toBe("/announcements");
  });
  it("asks for sign-in on a real weekend", () => {
    expect(redirectFor("real", "/announcements", false)).toBe("/auth");
    expect(redirectFor("real", "/cars", false)).toBe("/auth");
    expect(redirectFor("real", "/auth", false)).toBeNull();
    expect(redirectFor("real", "/auth", true)).toBe("/announcements");
    expect(redirectFor("real", "/announcements", true)).toBeNull();
  });
  it("stops everything when a key is missing", () => {
    expect(redirectFor("broken", "/announcements", false)).toBe("/setup");
    expect(redirectFor("broken", "/setup", false)).toBeNull();
  });
});

describe("pagesOf", () => {
  const pages = (...on: typeof weekend.pages) => pagesOf({ pages: on, lineup: undefined });

  it("always keeps the news, the profile and the guest list", () => {
    expect(pages()).toEqual([
      "/announcements", "/profile", "/admin/dashboard", "/admin/announcements", "/admin/guests", "/admin/presence",
    ]);
  });
  it("takes the admin page away with the page", () => {
    expect(pages("cars", "sleeping")).not.toContain("/admin/scores");
    expect(pages("scores")).toEqual(expect.arrayContaining(["/scores", "/admin/scores"]));
  });
  it("shows the map for the journeys, for the venue, or for both", () => {
    expect(pages("cars")).toContain("/map");
    expect(pages("cars")).not.toContain("/admin/map");
    expect(pages("siteMap")).toEqual(expect.arrayContaining(["/map", "/admin/map"]));
    expect(pages("planning", "scores", "sleeping")).not.toContain("/map");
  });
  it("keeps a line-up without a planning", () => {
    const on = pagesOf({ pages: [], lineup: { title: "DJs", emoji: "" } });
    expect(on).toEqual(expect.arrayContaining(["/planning", "/admin/lineup"]));
    expect(on).not.toContain("/admin/planning");
  });
});
