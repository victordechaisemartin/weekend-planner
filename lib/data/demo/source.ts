import type { Language } from "@/lib/weekend";
import { DEMO_ADMIN, DEMO_GUEST, exampleWeekend, type DemoState } from "@/lib/example/weekend";
import {
  byName,
  cleanActivity,
  cleanArtist,
  cleanBike,
  cleanCar,
  cleanDinnerVoteDraft,
  cleanMessage,
  cleanProfile,
  cleanSleeping,
  countReactions,
  DataError,
  moved,
  sortSleeping,
  type DataSource,
} from "../types";
import { sortActivities } from "@/lib/schedule";
import { createGames } from "./games";
import { asDataUrl } from "./picture";
import { createSiteMap } from "./site-map";
import { createStore, type KeyValueStorage } from "./store";

// Change this when the shape of DemoState changes, so that visitors with an
// older copy in their browser start from a fresh example.
const VERSION = 8;
export const STORAGE_KEY = "weekend-planner-demo";

export type Persona = "guest" | "admin";
type Saved = { version: number; startsAt: string; persona: Persona; weekend: DemoState };

export type DemoControls = {
  getPersona: () => Persona;
  setPersona: (persona: Persona) => void;
  reset: () => void;
  subscribe: (onChange: () => void) => () => void;
};

/** Plays the part of the database, with the same rules as the migration. */
export function createDemoSource(options: {
  storage: KeyValueStorage | null;
  language: Language;
  /** Keys of the moments in the settings file */
  moments: string[];
  /** When the event starts. The example travels with it. */
  startsAt: string;
  now?: () => Date;
}): { source: DataSource; controls: DemoControls; refresh: () => void } {
  const now = options.now ?? (() => new Date());
  const { startsAt } = options;

  // The demo moves a past event forward. The departures saved in the browser
  // would then be in the past, so the example starts again.
  const isSaved = (value: unknown): value is Saved => {
    const saved = value as Saved | null;
    return (
      typeof saved === "object" && saved?.version === VERSION && saved.startsAt === startsAt
    );
  };

  const store = createStore<Saved>(
    STORAGE_KEY,
    () => ({
      version: VERSION,
      startsAt,
      persona: "guest",
      weekend: exampleWeekend(now(), options.language, options.moments, startsAt),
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

  /** Your own car or bike, or any of them for an admin */
  function requireMine<T extends { id: string }>(list: T[], id: string, owner: (item: T) => string) {
    const item = list.find((i) => i.id === id);
    if (!item) throw new DataError("not_found");
    if (owner(item) !== me()) requireAdmin();
  }
  const person = (id: string) => ({
    id,
    name: weekend().guests.find((g) => g.id === id)?.name ?? "",
  });

  function changeArtist(id: string, fields: Partial<DemoState["artists"][number]>) {
    if (!weekend().artists.some((a) => a.id === id)) throw new DataError("not_found");
    change({ artists: weekend().artists.map((a) => (a.id === id ? { ...a, ...fields } : a)) });
  }
  function requireActivity(id: string) {
    if (!weekend().activities.some((a) => a.id === id)) throw new DataError("not_found");
  }

  const inPlace = (placeId: string) => weekend().sleepers.filter((s) => s.placeId === placeId);
  /** The sleepers once the visitor has moved to this place */
  const movedTo = (placeId: string) => [
    ...weekend().sleepers.filter((s) => s.guestId !== me()),
    { placeId, guestId: me() },
  ];

  const momentsOf = (guestId: string) =>
    weekend()
      .attendance.filter((a) => a.guestId === guestId)
      .map((a) => a.moment);

  const source: DataSource = {
    ...createGames({ weekend, change, isAdmin, requireAdmin, now, subscribe: store.subscribe }),
    ...createSiteMap({ weekend, change, requireAdmin, subscribe: store.subscribe }),

    account: null,

    admin: {
      async wipeGuests() {
        requireAdmin();
        const myId = me();
        const removed = new Set(weekend().guests.filter((g) => g.id !== myId).map((g) => g.id));
        const keptCars = new Set(weekend().cars.filter((c) => !removed.has(c.driverId)).map((c) => c.id));
        change({
          guests: weekend().guests.filter((g) => g.id === myId),
          attendance: weekend().attendance.filter((a) => !removed.has(a.guestId)),
          cars: weekend().cars.filter((c) => keptCars.has(c.id)),
          carPassengers: weekend().carPassengers.filter((p) => keptCars.has(p.carId) && !removed.has(p.guestId)),
          bikes: weekend().bikes.filter((b) => !removed.has(b.riderId)),
          sleepingPlaces: weekend().sleepingPlaces.filter((p) => !removed.has(p.hostId)),
          sleepers: weekend().sleepers.filter((s) => !removed.has(s.guestId)),
          adminIds: weekend().adminIds.filter((id) => !removed.has(id)),
        });
      },
    },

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
          .guests.map((guest) => ({ ...guest, moments: momentsOf(guest.id) }))
          .sort(byName);
      },
      subscribe: store.subscribe,
    },

    cars: {
      async list() {
        const { cars, carPassengers } = weekend();
        return cars
          .map(({ driverId, ...car }) => ({
            ...car,
            driver: person(driverId),
            passengers: carPassengers
              .filter((p) => p.carId === car.id)
              .map((p) => person(p.guestId)),
          }))
          .sort((a, b) => a.departsAt.localeCompare(b.departsAt));
      },
      async add(draft) {
        const car = { id: crypto.randomUUID(), driverId: me(), ...cleanCar(draft) };
        change({ cars: [...weekend().cars, car] });
      },
      async update(id, draft) {
        requireMine(weekend().cars, id, (c) => c.driverId);
        const fields = cleanCar(draft);
        if (weekend().carPassengers.filter((p) => p.carId === id).length > fields.seats) {
          throw new DataError("too_many_passengers");
        }
        change({ cars: weekend().cars.map((c) => (c.id === id ? { ...c, ...fields } : c)) });
      },
      async remove(id) {
        requireMine(weekend().cars, id, (c) => c.driverId);
        change({
          cars: weekend().cars.filter((c) => c.id !== id),
          carPassengers: weekend().carPassengers.filter((p) => p.carId !== id),
        });
      },
      async join(id) {
        const car = weekend().cars.find((c) => c.id === id);
        if (!car) throw new DataError("not_found");
        if (car.driverId === me()) throw new DataError("not_allowed");
        const inside = weekend().carPassengers.filter((p) => p.carId === id);
        if (inside.some((p) => p.guestId === me())) return;
        if (inside.length >= car.seats) throw new DataError("car_full");
        change({ carPassengers: [...weekend().carPassengers, { carId: id, guestId: me() }] });
      },
      async leave(id, guestId) {
        if (guestId !== me()) requireMine(weekend().cars, id, (c) => c.driverId);
        const others = weekend().carPassengers.filter(
          (p) => !(p.carId === id && p.guestId === guestId)
        );
        if (others.length === weekend().carPassengers.length) throw new DataError("not_found");
        change({ carPassengers: others });
      },
      subscribe: store.subscribe,
    },

    bikes: {
      async list() {
        return weekend().bikes.map(({ riderId, ...bike }) => ({ ...bike, rider: person(riderId) }));
      },
      async add(draft) {
        const bike = { id: crypto.randomUUID(), riderId: me(), ...cleanBike(draft) };
        change({ bikes: [...weekend().bikes, bike] });
      },
      async update(id, draft) {
        requireMine(weekend().bikes, id, (b) => b.riderId);
        const fields = cleanBike(draft);
        change({ bikes: weekend().bikes.map((b) => (b.id === id ? { ...b, ...fields } : b)) });
      },
      async remove(id) {
        requireMine(weekend().bikes, id, (b) => b.riderId);
        change({ bikes: weekend().bikes.filter((b) => b.id !== id) });
      },
      subscribe: store.subscribe,
    },

    sleeping: {
      async list() {
        const { sleepingPlaces, sleepers, guests } = weekend();
        return sortSleeping(
          sleepingPlaces.map(({ hostId, ...place }) => ({
            ...place,
            host: person(hostId),
            sleepers: guests
              .filter((g) => sleepers.some((s) => s.placeId === place.id && s.guestId === g.id))
              .map(({ id, name, snores }) => ({ id, name, snores })),
          }))
        );
      },
      async add(draft, hostSleepsHere) {
        const place = { id: crypto.randomUUID(), hostId: me(), ...cleanSleeping(draft) };
        if (place.kind === "room") requireAdmin();
        change({
          sleepingPlaces: [...weekend().sleepingPlaces, place],
          sleepers: hostSleepsHere ? movedTo(place.id) : weekend().sleepers,
        });
      },
      async update(id, draft) {
        requireMine(weekend().sleepingPlaces, id, (p) => p.hostId);
        const fields = cleanSleeping(draft);
        if (fields.kind === "room") requireAdmin();
        if (inPlace(id).length > fields.capacity) throw new DataError("too_many_guests");
        change({
          sleepingPlaces: weekend().sleepingPlaces.map((p) => (p.id === id ? { ...p, ...fields } : p)),
        });
      },
      async remove(id) {
        requireMine(weekend().sleepingPlaces, id, (p) => p.hostId);
        change({
          sleepingPlaces: weekend().sleepingPlaces.filter((p) => p.id !== id),
          sleepers: weekend().sleepers.filter((s) => s.placeId !== id),
        });
      },
      async join(id) {
        const place = weekend().sleepingPlaces.find((p) => p.id === id);
        if (!place) throw new DataError("not_found");
        if (inPlace(id).some((s) => s.guestId === me())) return;
        if (inPlace(id).length >= place.capacity) throw new DataError("place_full");
        change({ sleepers: movedTo(id) });
      },
      async leave(id, guestId) {
        if (guestId !== me()) requireMine(weekend().sleepingPlaces, id, (p) => p.hostId);
        if (!inPlace(id).some((s) => s.guestId === guestId)) throw new DataError("not_found");
        change({
          sleepers: weekend().sleepers.filter((s) => !(s.placeId === id && s.guestId === guestId)),
        });
      },
      subscribe: store.subscribe,
    },

    lineup: {
      async list() {
        return weekend().artists.map((a) =>
          a.revealed || isAdmin() ? a : { ...a, name: "", alias: "", style: "", photo: null }
        );
      },
      async add(draft) {
        requireAdmin();
        const { photo, ...fields } = cleanArtist(draft);
        const artist = {
          id: crypto.randomUUID(),
          ...fields,
          photo: photo ? await asDataUrl(photo) : null,
        };
        change({ artists: [...weekend().artists, artist] });
      },
      async update(id, draft) {
        requireAdmin();
        const { photo, ...fields } = cleanArtist(draft);
        const picture = photo ? await asDataUrl(photo) : photo;
        changeArtist(id, picture === undefined ? fields : { ...fields, photo: picture });
      },
      async setRevealed(id, revealed) {
        requireAdmin();
        changeArtist(id, { revealed });
      },
      async move(id, by) {
        requireAdmin();
        const artists = moved(weekend().artists, id, by);
        if (artists) change({ artists });
      },
      async remove(id) {
        requireAdmin();
        changeArtist(id, {});
        change({ artists: weekend().artists.filter((a) => a.id !== id) });
      },
      subscribe: store.subscribe,
    },

    planning: {
      async get() {
        const { planningVisible: visible, activities } = weekend();
        return { visible, activities: visible || isAdmin() ? sortActivities(activities) : [] };
      },
      async setVisible(visible) {
        requireAdmin();
        change({ planningVisible: visible });
      },
      async add(draft) {
        requireAdmin();
        const activity = { id: crypto.randomUUID(), ...cleanActivity(draft) };
        change({ activities: [...weekend().activities, activity] });
      },
      async update(id, draft) {
        requireAdmin();
        requireActivity(id);
        const fields = cleanActivity(draft);
        change({
          activities: weekend().activities.map((a) => (a.id === id ? { ...a, ...fields } : a)),
        });
      },
      async remove(id) {
        requireAdmin();
        requireActivity(id);
        change({ activities: weekend().activities.filter((a) => a.id !== id) });
      },
      subscribe: store.subscribe,
    },

    dinnerVote: {
      async get() {
        const dv = weekend().dinnerVote;
        if (!dv) return null;
        const myId = me();
        return {
          id: dv.id,
          question: dv.question,
          options: dv.options.map((o) => ({
            ...o,
            count: dv.ballots.filter((b) => b.optionId === o.id).length,
          })),
          myVote: dv.ballots.find((b) => b.guestId === myId)?.optionId ?? null,
        };
      },
      async create(draft) {
        requireAdmin();
        const { question, options } = cleanDinnerVoteDraft(draft);
        change({
          dinnerVote: {
            id: crypto.randomUUID(),
            question,
            options: options.map((label, i) => ({ id: crypto.randomUUID(), label, position: i })),
            ballots: [],
          },
        });
      },
      async remove() {
        requireAdmin();
        change({ dinnerVote: null });
      },
      async vote(optionId) {
        const dv = weekend().dinnerVote;
        if (!dv) throw new DataError("not_found");
        if (!dv.options.some((o) => o.id === optionId)) throw new DataError("not_found");
        const myId = me();
        change({
          dinnerVote: {
            ...dv,
            ballots: [
              ...dv.ballots.filter((b) => b.guestId !== myId),
              { guestId: myId, optionId },
            ],
          },
        });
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
