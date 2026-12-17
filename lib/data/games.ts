import type { TeamColor } from "@/lib/teams";
import { cleanName, cleanText, DataError } from "./clean";

// Teams, points, the tournament and bingo.

type Subscribe = (onChange: () => void) => () => void;

export type Team = { id: string; name: string; color: TeamColor; emoji: string };
export type TeamDraft = Omit<Team, "id">;

export type Category = {
  id: string;
  label: string;
  emoji: string;
  /** The amounts to choose from when adding points */
  presets: number[];
};
export type CategoryDraft = Omit<Category, "id">;

export type Entry = {
  id: string;
  teamId: string;
  categoryId: string;
  /** Below zero for a penalty */
  points: number;
  description: string;
  createdAt: string;
};
export type EntryDraft = Omit<Entry, "id" | "createdAt">;

/** Guests get no entries while the page is closed. */
export type Scores = {
  visible: boolean;
  teams: Team[];
  categories: Category[];
  /** The latest first */
  entries: Entry[];
};

export type Pair = { id: string; name: string; teamId: string; pool: string | null };
export type PairDraft = Omit<Pair, "id">;

export const ROUNDS = ["pool", "quarter", "semi", "final"] as const;
export type Round = (typeof ROUNDS)[number];

export type Match = {
  id: string;
  pair1Id: string;
  pair2Id: string;
  score1: number;
  score2: number;
  round: Round;
  /** False while the match is only planned */
  completed: boolean;
};
export type MatchDraft = Omit<Match, "id">;
export type Tournament = { pairs: Pair[]; matches: Match[] };

export const DIFFICULTIES = ["easy", "medium", "hard", "hardcore"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const BINGO_SIZE = 25;
export type BingoSquare = {
  /** 0 to 24, from left to right and top to bottom */
  position: number;
  label: string;
  difficulty: Difficulty;
  /** Given to every team from the start */
  isBonus: boolean;
};

/** Everything that changes something here is for admins. */
export type GamesSource = {
  scores: {
    get: () => Promise<Scores>;
    setVisible: (visible: boolean) => Promise<void>;
    add: (draft: EntryDraft) => Promise<void>;
    remove: (id: string) => Promise<void>;
    subscribe: Subscribe;
  };
  teams: {
    add: (draft: TeamDraft) => Promise<void>;
    update: (id: string, draft: TeamDraft) => Promise<void>;
    /** Takes the team's points, pairs and matches with it */
    remove: (id: string) => Promise<void>;
  };
  categories: {
    add: (draft: CategoryDraft) => Promise<void>;
    update: (id: string, draft: CategoryDraft) => Promise<void>;
    /** Refused ("in_use") while points were given in this category */
    remove: (id: string) => Promise<void>;
  };
  tournament: {
    get: () => Promise<Tournament>;
    addPair: (draft: PairDraft) => Promise<void>;
    updatePair: (id: string, draft: PairDraft) => Promise<void>;
    /** Takes the pair's matches with it */
    removePair: (id: string) => Promise<void>;
    addMatch: (draft: MatchDraft) => Promise<void>;
    updateMatch: (id: string, draft: MatchDraft) => Promise<void>;
    removeMatch: (id: string) => Promise<void>;
    subscribe: Subscribe;
  };
  bingo: {
    /** Only the squares that are filled in */
    list: () => Promise<BingoSquare[]>;
    save: (squares: BingoSquare[]) => Promise<void>;
    clear: (position: number) => Promise<void>;
    subscribe: Subscribe;
  };
};

export const GAME_NAME_MAX = 40;
export const DESCRIPTION_MAX = 120;
export const SQUARE_MAX = 60;
export const POINTS_MAX = 1000;
const EMOJI_MAX = 16;

const isPoints = (n: number) => Number.isInteger(n) && n !== 0 && Math.abs(n) <= POINTS_MAX;

export const cleanTeam = ({ name, color, emoji }: TeamDraft): TeamDraft => ({
  name: cleanName(name, GAME_NAME_MAX),
  color,
  emoji: cleanText(emoji, EMOJI_MAX),
});

export function cleanCategory({ label, emoji, presets }: CategoryDraft): CategoryDraft {
  if (presets.length === 0 || !presets.every(isPoints)) {
    throw new DataError("invalid", "Unusable points");
  }
  return {
    label: cleanName(label, GAME_NAME_MAX),
    emoji: cleanText(emoji, EMOJI_MAX),
    presets: [...new Set(presets)].sort((a, b) => a - b),
  };
}

export function cleanEntry({ teamId, categoryId, points, description }: EntryDraft): EntryDraft {
  if (!isPoints(points)) throw new DataError("invalid", "Unusable points");
  return { teamId, categoryId, points, description: cleanText(description, DESCRIPTION_MAX) };
}

export function cleanPair({ name, teamId, pool }: PairDraft): PairDraft {
  if (pool !== null && !/^[A-H]$/.test(pool)) throw new DataError("invalid", "Unusable pool");
  return { name: cleanName(name, GAME_NAME_MAX), teamId, pool };
}

export function cleanMatch(draft: MatchDraft): MatchDraft {
  const { pair1Id, pair2Id, round, completed } = draft;
  // A planned match has no score yet.
  const [score1, score2] = completed ? [draft.score1, draft.score2] : [0, 0];
  if (pair1Id === pair2Id) throw new DataError("invalid", "A pair cannot play itself");
  if (![score1, score2].every((s) => Number.isInteger(s) && s >= 0 && s <= POINTS_MAX)) {
    throw new DataError("invalid", "Unusable score");
  }
  if (completed && round !== "pool" && score1 === score2) throw new DataError("needs_winner");
  return { pair1Id, pair2Id, score1, score2, round, completed };
}

export function cleanSquare({ position, label, difficulty, isBonus }: BingoSquare): BingoSquare {
  if (!Number.isInteger(position) || position < 0 || position >= BINGO_SIZE) {
    throw new DataError("invalid", "No such square");
  }
  return { position, label: cleanName(label, SQUARE_MAX), difficulty, isBonus };
}
