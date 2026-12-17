import type { Mode } from "./env";

export const HOME = "/announcements";

/**
 * Pages that go through the data layer. The others still expect the old
 * database, so nobody is sent to them. Add a page here once it is converted.
 */
const READY_PAGES = [
  "/announcements",
  "/cars",
  "/map",
  "/planning",
  "/profile",
  "/scores",
  "/sleeping",
  "/admin/announcements",
  "/admin/lineup",
  "/admin/planning",
  "/admin/presence",
  "/admin/scores",
];

/** Where someone with an account enters the invite code. The demo has no accounts. */
export const JOIN = "/join";
/** Where a new guest lands after joining */
export const WELCOME = "/profile";

export function isReady(path: string): boolean {
  return READY_PAGES.includes(path);
}

/** Where to send a visitor instead of `path`, or null to let them through. */
export function redirectFor(mode: Mode, path: string, signedIn: boolean): string | null {
  if (mode === "broken") return path === "/setup" ? null : "/setup";

  const isAuthPage = path === "/auth" || path.startsWith("/auth/");
  if (mode === "real") {
    if (!signedIn) return isAuthPage ? null : "/auth";
    if (isAuthPage) return path === "/auth" ? HOME : null;
    if (path === JOIN) return null;
  }
  if (isReady(path)) return null;
  return path === "/admin" ? "/admin/announcements" : HOME;
}
