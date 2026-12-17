import type { Language } from "@/lib/weekend";
import { DEMO_ADMIN, DEMO_GUEST, exampleWeekend, type DemoState } from "@/lib/example/weekend";
import {
  byName,
  cleanMessage,
  cleanProfile,
  countReactions,
  DataError,
  type DataSource,
} from "../types";
import { createStore, type KeyValueStorage } from "./store";

// Change this when the shape of DemoState changes, so that visitors with an
// older copy in their browser start from a fresh example.
const VERSION = 2;
export const STORAGE_KEY = "weekend-planner-demo";

export type Persona = "guest" | "admin";
type Saved = { version: number; persona: Persona; weekend: DemoState };

export type DemoControls = {
  getPersona: () => Persona;
  setPersona: (persona: Persona) => void;
  reset: () => void;
  subscribe: (onChange: () => void) => () => void;
};

const isSaved = (value: unknown): value is Saved =>
  typeof value === "object" && value !== null && (value as Saved).version === VERSION;

/** Plays the part of the database, with the same rules as the migration. */
export function createDemoSource(options: {
  storage: KeyValueStorage | null;
  language: Language;
  /** Keys of the moments in the settings file */
  moments: string[];
  now?: () => Date;
}): { source: DataSource; controls: DemoControls; refresh: () => void } {
  const now = options.now ?? (() => new Date());
  const store = createStore<Saved>(
    STORAGE_KEY,
    () => ({
      version: VERSION,
      persona: "guest",
      weekend: exampleWeekend(now(), options.language, options.moments),
    }),
    isSaved,
    options.storage
  );

  const weekend = () => store.get().weekend;
  const change = (part: Partial<DemoState>) =>
    store.set({ ...store.get(), weekend: { ...weekend(), ...part } });
  const me = () => (store.get().persona === "admin" ? DEMO_ADMIN : DEMO_GUEST);
  const isAdmin = () => weekend().adminIds.includes(me());

  function requireAdmin() {
    if (!isAdmin()) throw new DataError("not_allowed");
  }
  function requireAnnouncement(id: string) {
    if (!weekend().announcements.some((a) => a.id === id)) throw new DataError("not_found");
  }

  const momentsOf = (guestId: string) =>
    weekend()
      .attendance.filter((a) => a.guestId === guestId)
      .map((a) => a.moment);

  const source: DataSource = {
    account: null,

    session: {
      async get() {
        const guest = weekend().guests.find((g) => g.id === me());
        return guest
          ? { status: "ready", guest: { id: guest.id, name: guest.name }, isAdmin: isAdmin() }
          : { status: "not-joined" };
      },
      subscribe: store.subscribe,
    },

    profile: {
      async get() {
        const guest = weekend().guests.find((g) => g.id === me());
        if (!guest) throw new DataError("not_found");
        const { name, diets, beer, wine, spirits, snores } = guest;
        return cleanProfile({
          name, diets, beer, wine, spirits, snores,
          moments: momentsOf(guest.id),
        });
      },
      async save(profile) {
        const { moments, ...answers } = cleanProfile(profile);
        change({
          guests: weekend().guests.map((g) => (g.id === me() ? { ...g, ...answers } : g)),
          attendance: [
            ...weekend().attendance.filter((a) => a.guestId !== me()),
            ...moments.map((moment) => ({ guestId: me(), moment })),
          ],
        });
      },
      subscribe: store.subscribe,
    },

    attendance: {
      async list() {
        return weekend()
          .guests.map(({ id, name, diets }) => ({ id, name, diets, moments: momentsOf(id) }))
          .sort(byName);
      },
      subscribe: store.subscribe,
    },

    news: {
      async list() {
        const { announcements, reactions } = weekend();
        return announcements
          .map((a) => ({
            ...a,
            reactions: countReactions(reactions.filter((r) => r.announcementId === a.id), me()),
          }))
          .sort(
            (a, b) =>
              Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt)
          );
      },

      async counts() {
        const { guests, cars, carPassengers } = weekend();
        const taken = (carId: string) => carPassengers.filter((p) => p.carId === carId).length;
        return {
          guests: guests.length,
          cars: cars.length,
          freeSeats: cars.reduce((sum, car) => sum + Math.max(0, car.seats - taken(car.id)), 0),
        };
      },

      async create(draft) {
        requireAdmin();
        const message = cleanMessage(draft.message);
        change({
          announcements: [
            ...weekend().announcements,
            {
              id: crypto.randomUUID(),
              message,
              pinned: draft.pinned,
              createdAt: now().toISOString(),
            },
          ],
        });
      },

      async update(id, fields) {
        requireAdmin();
        requireAnnouncement(id);
        const message = fields.message === undefined ? undefined : cleanMessage(fields.message);
        change({
          announcements: weekend().announcements.map((a) =>
            a.id === id
              ? { ...a, message: message ?? a.message, pinned: fields.pinned ?? a.pinned }
              : a
          ),
        });
      },

      async remove(id) {
        requireAdmin();
        requireAnnouncement(id);
        change({
          announcements: weekend().announcements.filter((a) => a.id !== id),
          reactions: weekend().reactions.filter((r) => r.announcementId !== id),
        });
      },

      async react(id, emoji, on) {
        requireAnnouncement(id);
        const others = weekend().reactions.filter(
          (r) => !(r.announcementId === id && r.guestId === me() && r.emoji === emoji)
        );
        change({
          reactions: on ? [...others, { announcementId: id, guestId: me(), emoji }] : others,
        });
      },

      subscribe: store.subscribe,
    },
  };

  return {
    source,
    controls: {
      getPersona: () => store.get().persona,
      setPersona: (persona) => store.set({ ...store.get(), persona }),
      reset: store.reset,
      subscribe: store.subscribe,
    },
    refresh: store.refresh,
  };
}
