import { describe, expect, it } from "vitest";
import { modeFor } from "./env";
import { redirectFor } from "./routes";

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
    expect(redirectFor("demo", "/admin", false)).toBe("/admin/announcements");
  });
  it("has a joining page only where there are accounts", () => {
    expect(redirectFor("demo", "/join", false)).toBe("/announcements");
    expect(redirectFor("real", "/join", false)).toBe("/auth");
    expect(redirectFor("real", "/join", true)).toBeNull();
  });
  it("keeps visitors away from pages that are not converted", () => {
    expect(redirectFor("demo", "/admin/guests", false)).toBe("/announcements");
    expect(redirectFor("real", "/admin/guests", true)).toBe("/announcements");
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
