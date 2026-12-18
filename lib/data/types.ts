import { cleanText, DataError } from "./clean";
import type { GamesSource } from "./games";
import type { SiteMapSource } from "./site-map";
import { SLEEPING_KINDS, type SleepingKind } from "@/lib/weekend";

export { DataError, type DataErrorCode } from "./clean";
export * from "./games";
export * from "./site-map";

// What the screens know about data. They never talk to Supabase or to the demo
// directly, so both behave the same.

export const REACTIONS = ["🌸", "🎉", "❤️", "🌼"] as const;
export type ReactionEmoji = (typeof REACTIONS)[number];

export type Session =
  | { status: "signed-out" }
  /** Has an account but has not joined with the invite code yet */
  | { status: "not-joined" }
  | { status: "ready"; guest: { id: string; name: string }; isAdmin: boolean };

export type Reaction = { emoji: ReactionEmoji; count: number; mine: boolean };

export type Announcement = {
  id: string;
  message: string;
  pinned: boolean;
  createdAt: string;
  /** Always one entry per emoji in REACTIONS, in that order */
  reactions: Reaction[];
};

export type AnnouncementDraft = { message: string; pinned: boolean };

/** 0 = none, 3 = a lot */
export type DrinkLevel = 0 | 1 | 2 | 3;

export type Profile = {
  name: string;
  /** Keys from lib/diets.ts, in alphabetical order */
  diets: string[];
  beer: DrinkLevel;
  wine: DrinkLevel;
  spirits: DrinkLevel;
  snores: boolean;
  /** Keys from lib/moments.ts, in alphabetical order */
  moments: string[];
};

/** What a guest has told about themselves */
export type Attendee = { id: string } & Profile;

/** Signing in and joining. The demo has no accounts. */
export type Account = {
  signIn: (email: string, password: string) => Promise<void>;
  /** "check-email" when Supabase is set to confirm addresses first */
  signUp: (email: string, password: string) => Promise<"signed-in" | "check-email">;
  signOut: () => Promise<void>;
  /** Enters the weekend with the invite code */
  join: (code: string, name: string) => Promise<void>;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  setPassword: (password: string) => Promise<void>;
  /** Called when someone arrives from a "reset your password" link */
  onRecovery: Subscribe;
};

/** The coordinates are missing when the address was not found. */
export type Place = { address: string; lat: number | null; lng: number | null };
type Person = { id: string; name: string };

export type Car = {
  id: string;
  driver: Person;
  /** The driver's own seat is not counted */
  seats: number;
  from: Place;
  stops: Place[];
  departsAt: string;
  note: string;
  /** In the order they joined */
  passengers: Person[];
};
export type CarDraft = Pick<Car, "seats" | "from" | "stops" | "departsAt" | "note">;

export type Bike = {
  id: string;
  rider: Person;
  from: Place | null;
  departsAt: string | null;
  model: string;
  note: string;
};
export type BikeDraft = { from: Place; departsAt: string | null; model: string; note: string };

export type Sleeper = Person & { snores: boolean };

export type SleepingPlace = {
  id: string;
  host: Person;
  name: string;
  kind: SleepingKind;
  /** For everyone, host included */
  capacity: number;
  /** The host first, when they sleep there, then in alphabetical order */
  sleepers: Sleeper[];
};
export type SleepingDraft = Pick<SleepingPlace, "name" | "kind" | "capacity">;

/** Guests get a hidden artist as an empty card: no name, no photo. */
export type Artist = {
  id: string;
  name: string;
  alias: string;
  style: string;
  /** Address of the picture */
  photo: string | null;
  revealed: boolean;
};
export type ArtistDraft = Pick<Artist, "name" | "alias" | "style" | "revealed"> & {
  /** A new picture, null to remove it, or nothing to keep the one there is */
  photo?: Blob | null;
};

export type Activity = {
  id: string;
  /** 0 is the first day */
  day: number;
  /** As people write it: "18h", "13h-16h", or nothing */
  time: string;
  name: string;
};
export type ActivityDraft = Omit<Activity, "id">;
/** Guests get no activities until an admin shows the planning. */
export type Planning = { visible: boolean; activities: Activity[] };

export type Counts = { guests: number; cars: number; freeSeats: number };

/** Call the returned function to stop listening. */
export type Subscribe = (onChange: () => void) => () => void;

export type DinnerOption = { id: string; label: string; position: number; count: number };

export type DinnerVote = {
  id: string;
  question: string;
  options: DinnerOption[];
  /** The option id this guest voted for, or null */
  myVote: string | null;
};

export type DinnerVoteDraft = { question: string; options: string[] };

export type DataSource = GamesSource & SiteMapSource & {
  account: Account | null;
  admin: {
    /** After the weekend: removes every guest except the current admin. Cascades to cars, beds, etc. */
    wipeGuests: () => Promise<void>;
  };
  session: {
    get: () => Promise<Session>;
    subscribe: Subscribe;
  };
  profile: {
    /** The signed-in guest's own answers */
    get: () => Promise<Profile>;
    save: (profile: Profile) => Promise<void>;
    subscribe: Subscribe;
  };
  attendance: {
    /** Everyone, in alphabetical order */
    list: () => Promise<Attendee[]>;
    subscribe: Subscribe;
  };
  cars: {
    /** The first to leave comes first */
    list: () => Promise<Car[]>;
    add: (draft: CarDraft) => Promise<void>;
    update: (id: string, draft: CarDraft) => Promise<void>;
    remove: (id: string) => Promise<void>;
    join: (id: string) => Promise<void>;
    /** Yourself, or a passenger if you are the driver or an admin */
    leave: (id: string, guestId: string) => Promise<void>;
    subscribe: Subscribe;
  };
  bikes: {
    list: () => Promise<Bike[]>;
    add: (draft: BikeDraft) => Promise<void>;
    update: (id: string, draft: BikeDraft) => Promise<void>;
    remove: (id: string) => Promise<void>;
    subscribe: Subscribe;
  };
  /** Everyone has one bed: taking a place frees the one they had. */
  sleeping: {
    /** By kind, then by name */
    list: () => Promise<SleepingPlace[]>;
    add: (draft: SleepingDraft, hostSleepsHere: boolean) => Promise<void>;
    update: (id: string, draft: SleepingDraft) => Promise<void>;
    remove: (id: string) => Promise<void>;
    join: (id: string) => Promise<void>;
    /** Yourself, or someone else if you are the host or an admin */
    leave: (id: string, guestId: string) => Promise<void>;
    subscribe: Subscribe;
  };
  lineup: {
    /** In the order chosen by the admins */
    list: () => Promise<Artist[]>;
    /** Everything below is for admins */
    add: (draft: ArtistDraft) => Promise<void>;
    update: (id: string, draft: ArtistDraft) => Promise<void>;
    setRevealed: (id: string, revealed: boolean) => Promise<void>;
    /** One step up (-1) or down (1) */
    move: (id: string, by: -1 | 1) => Promise<void>;
    remove: (id: string) => Promise<void>;
    subscribe: Subscribe;
  };
  planning: {
    /** Activities in the order of the weekend */
    get: () => Promise<Planning>;
    /** Everything below is for admins */
    setVisible: (visible: boolean) => Promise<void>;
    add: (draft: ActivityDraft) => Promise<void>;
    update: (id: string, draft: ActivityDraft) => Promise<void>;
    remove: (id: string) => Promise<void>;
    subscribe: Subscribe;
  };
  dinnerVote: {
    /** The current vote question, or null if none has been created */
    get: () => Promise<DinnerVote | null>;
    /** Admin only: create a vote. Replaces any existing one. */
    create: (draft: DinnerVoteDraft) => Promise<void>;
    /** Admin only: delete the current vote */
    remove: () => Promise<void>;
    /** Cast or change your vote */
    vote: (optionId: string) => Promise<void>;
    subscribe: Subscribe;
  };
  news: {
    /** Pinned first, then newest first */
    list: () => Promise<Announcement[]>;
    counts: () => Promise<Counts>;
    create: (draft: AnnouncementDraft) => Promise<void>;
    update: (id: string, change: Partial<AnnouncementDraft>) => Promise<void>;
    remove: (id: string) => Promise<void>;
    /** Adds (on) or takes back (off) your own reaction */
    react: (id: string, emoji: ReactionEmoji, on: boolean) => Promise<void>;
    subscribe: Subscribe;
  };
};

export function countReactions(
  rows: { emoji: string; guestId: string }[],
  me: string | null
): Reaction[] {
  return REACTIONS.map((emoji) => {
    const same = rows.filter((r) => r.emoji === emoji);
    return { emoji, count: same.length, mine: same.some((r) => r.guestId === me) };
  });
}

export function cleanMessage(message: string): string {
  const text = message.trim();
  if (!text) throw new DataError("invalid", "The message is empty");
  return text;
}

export const NAME_MAX = 80;

/** Puts answers in one fixed order, so that equal profiles compare as equal. */
export function cleanProfile(profile: Profile): Profile {
  const name = profile.name.trim();
  if (!name || name.length > NAME_MAX) throw new DataError("invalid", "Unusable name");
  const sorted = (list: string[]) => [...new Set(list)].sort();
  return { ...profile, name, diets: sorted(profile.diets), moments: sorted(profile.moments) };
}

/** Accents do not push a name to the end: Élise comes before Farid. */
export function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
}

export const SEATS_MAX = 60;
export const STOPS_MAX = 5;
export const ADDRESS_MAX = 200;
export const NOTE_MAX = 200;
export const MODEL_MAX = 60;

function cleanPlace(place: Place): Place {
  const address = cleanText(place.address, ADDRESS_MAX);
  if (!address) throw new DataError("invalid", "The address is empty");
  return { address, lat: place.lat, lng: place.lng };
}

function cleanDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new DataError("invalid", "Unusable date");
  return date.toISOString();
}

export function cleanCar(draft: CarDraft): CarDraft {
  if (!Number.isInteger(draft.seats) || draft.seats < 1 || draft.seats > SEATS_MAX) {
    throw new DataError("invalid", "Unusable number of seats");
  }
  if (draft.stops.length > STOPS_MAX) throw new DataError("invalid", "Too many stops");
  return {
    seats: draft.seats,
    from: cleanPlace(draft.from),
    stops: draft.stops.map(cleanPlace),
    departsAt: cleanDate(draft.departsAt),
    note: cleanText(draft.note, NOTE_MAX),
  };
}

export function cleanBike(draft: BikeDraft): BikeDraft {
  return {
    from: cleanPlace(draft.from),
    departsAt: draft.departsAt === null ? null : cleanDate(draft.departsAt),
    model: cleanText(draft.model, MODEL_MAX),
    note: cleanText(draft.note, NOTE_MAX),
  };
}

export const CAPACITY_MAX = 60;
export const PLACE_NAME_MAX = 40;

export function cleanSleeping({ name, kind, capacity }: SleepingDraft): SleepingDraft {
  const clean = cleanText(name, PLACE_NAME_MAX);
  if (!clean) throw new DataError("invalid", "The name is empty");
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > CAPACITY_MAX) {
    throw new DataError("invalid", "Unusable capacity");
  }
  return { name: clean, kind, capacity };
}

export function sortSleeping(places: SleepingPlace[]): SleepingPlace[] {
  const order = (p: SleepingPlace) => SLEEPING_KINDS.indexOf(p.kind);
  return places
    .map((p) => ({
      ...p,
      sleepers: [...p.sleepers].sort(
        (a, b) => Number(b.id === p.host.id) - Number(a.id === p.host.id) || byName(a, b)
      ),
    }))
    .sort((a, b) => order(a) - order(b) || byName(a, b));
}

export function freeBeds(place: { capacity: number; sleepers: unknown[] }): number {
  return Math.max(0, place.capacity - place.sleepers.length);
}

export const ARTIST_MAX = 60;
export const ACTIVITY_MAX = 80;
export const TIME_MAX = 20;
/** The last day the database accepts, counting from 0 */
export const LAST_DAY = 13;
/** The database refuses any other picture. */
export const PHOTO_TYPES = ["image/webp", "image/png", "image/jpeg"];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export function cleanArtist(draft: ArtistDraft): ArtistDraft {
  const { photo, revealed } = draft;
  const name = cleanText(draft.name, ARTIST_MAX);
  if (!name) throw new DataError("invalid", "The name is empty");
  if (photo && (!PHOTO_TYPES.includes(photo.type) || photo.size > PHOTO_MAX_BYTES)) {
    throw new DataError("bad_photo");
  }
  return {
    name,
    alias: cleanText(draft.alias, ARTIST_MAX),
    style: cleanText(draft.style, ARTIST_MAX),
    revealed,
    photo,
  };
}

export const DINNER_QUESTION_MAX = 120;
export const DINNER_OPTION_MAX = 60;
export const DINNER_OPTIONS_MIN = 2;
export const DINNER_OPTIONS_MAX = 5;

export function cleanDinnerVoteDraft(draft: DinnerVoteDraft): DinnerVoteDraft {
  const question = cleanText(draft.question, DINNER_QUESTION_MAX);
  if (!question) throw new DataError("invalid", "The question is empty");
  const options = draft.options.map((o) => cleanText(o, DINNER_OPTION_MAX)).filter(Boolean);
  if (options.length < DINNER_OPTIONS_MIN || options.length > DINNER_OPTIONS_MAX) {
    throw new DataError("invalid", `Need ${DINNER_OPTIONS_MIN}–${DINNER_OPTIONS_MAX} options`);
  }
  return { question, options };
}

export function cleanActivity(draft: ActivityDraft): ActivityDraft {
  const name = cleanText(draft.name, ACTIVITY_MAX);
  if (!name) throw new DataError("invalid", "The activity is empty");
  if (!Number.isInteger(draft.day) || draft.day < 0 || draft.day > LAST_DAY) {
    throw new DataError("invalid", "Unusable day");
  }
  return { day: draft.day, time: cleanText(draft.time, TIME_MAX), name };
}

/** The same list with one item moved one step, or null if it cannot move */
export function moved<T extends { id: string }>(list: T[], id: string, by: -1 | 1): T[] | null {
  const from = list.findIndex((item) => item.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= list.length) return null;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function freeSeats(car: { seats: number; passengers: unknown[] }): number {
  return Math.max(0, car.seats - car.passengers.length);
}
