import type { Mode } from "./env";
import type { WeekendConfig } from "./weekend";
import { weekend } from "@/weekend.config";

export const HOME = "/announcements";
export const ADMIN_HOME = "/admin/dashboard";

/** The pages that exist with these settings. The others send visitors to HOME. */
export function pagesOf({ pages, lineup }: Pick<WeekendConfig, "pages" | "lineup">): string[] {
  const has = (page: (typeof pages)[number]) => pages.includes(page);
  const when = (on: unknown, ...paths: string[]) => (on ? paths : []);
  return [
    HOME,
    "/profile",
    ADMIN_HOME,
    "/admin/announcements",
    "/admin/guests",
    "/admin/presence",
    ...when(has("planning"), "/planning", "/admin/planning"),
    ...when(lineup, "/planning", "/admin/lineup"),
    ...when(has("scores"), "/scores", "/admin/scores"),
    ...when(has("cars"), "/cars", "/map"),
    ...when(has("sleeping"), "/sleeping"),
    ...when(has("siteMap"), "/map", "/admin/map"),
  ];
}

const PAGES = pagesOf(weekend);

/** Where someone with an account enters the invite code. The demo has no accounts. */
export const JOIN = "/join";
/** Where a new guest lands after joining */
export const WELCOME = "/profile";

export function isOn(path: string): boolean {
  return PAGES.includes(path);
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
  if (isOn(path)) return null;
  return path === "/admin" ? ADMIN_HOME : HOME;
}
