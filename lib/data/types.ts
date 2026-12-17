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

export type Attendee = { id: string; name: string; diets: string[]; moments: string[] };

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

export type Counts = { guests: number; cars: number; freeSeats: number };

/** Call the returned function to stop listening. */
export type Subscribe = (onChange: () => void) => () => void;

export type DataSource = {
  account: Account | null;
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

export type DataErrorCode =
  | "not_allowed"
  | "not_found"
  | "invalid"
  | "failed"
  // signing in and joining
  | "bad_login"
  | "email_taken"
  | "weak_password"
  | "not_confirmed"
  | "wrong_code"
  | "expired_code"
  | "no_email"
  | "too_many";

export class DataError extends Error {
  constructor(
    readonly code: DataErrorCode,
    detail?: string
  ) {
    super(detail ?? code);
    this.name = "DataError";
  }
}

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
