import type { BingoSquare, Category, Entry, Match, Pair, Team } from "@/lib/data/games";
import type { Language } from "@/lib/weekend";
import { exampleBingo } from "./bingo";

export type GamesState = {
  scoresVisible: boolean;
  teams: Team[];
  categories: Category[];
  entries: Entry[];
  pairs: Pair[];
  matches: Match[];
  bingo: BingoSquare[];
};

const WORDS = {
  fr: {
    teams: ["Les Roses", "Les Pivoines", "Les Tournesols", "Les Marguerites"],
    categories: ["Bingo", "Tournoi", "Capture du drapeau", "Course de relais", "Concours de cocktails", "Costumes"],
    reasons: ["Lever du soleil", "Deux victoires en poule", "Drapeau trouvé en 4 minutes", "Le Spritz au sureau", "Costume de jardinier", "Retard au dîner", "Photo fleurie", "Arrivée en tête", "Le jardin sur la tête"],
    pairs: ["Les Pouces Verts", "Bêche Party", "Les Arrosoirs", "Terre à Terre", "Duo du Potager", "Les Râteaux", "Compost & Co", "Les Sécateurs"],
  },
  en: {
    teams: ["Roses", "Peonies", "Sunflowers", "Daisies"],
    categories: ["Bingo", "Tournament", "Capture the flag", "Relay race", "Cocktail contest", "Costumes"],
    reasons: ["Sunrise", "Two wins in the pool", "Flag found in 4 minutes", "The elderflower Spritz", "Gardener costume", "Late for dinner", "Flowery photo", "First to finish", "A garden on the head"],
    pairs: ["Green Thumbs", "Spade Parade", "Watering Cans", "Down to Earth", "Patch Pals", "The Rakes", "Compost & Co", "The Pruners"],
  },
} satisfies Record<Language, Record<string, string[]>>;

const TEAMS: [id: string, color: Team["color"], emoji: string][] = [
  ["roses", "red", "🌹"],
  ["peonies", "pink", "🌺"],
  ["sunflowers", "yellow", "🌻"],
  ["daisies", "white", "🌼"],
];
const CATEGORIES: [id: string, emoji: string, presets: number[]][] = [
  ["bingo", "🎯", [1, 2, 3, 5]],
  ["tournament", "🏓", [10, 15, 20]],
  ["flag", "🚩", [10, 15, 20]],
  ["relay", "🏅", [5, 10]],
  ["cocktails", "🍹", [10, 15, 20]],
  ["costumes", "👗", [2, 5, 10]],
];
// From the latest to the first
const ENTRIES: [team: string, category: string, points: number, hoursAgo: number][] = [
  ["sunflowers", "bingo", 5, 0.4],
  ["roses", "tournament", 15, 1.5],
  ["daisies", "flag", 20, 3],
  ["peonies", "cocktails", 20, 5],
  ["sunflowers", "costumes", 10, 6],
  ["roses", "relay", -2, 8],
  ["peonies", "bingo", 1, 9],
  ["roses", "relay", 10, 26],
  ["peonies", "costumes", 5, 27],
];
// Everyone has played everyone in both pools. One semi-final is left.
const POOL_SCORES: Record<"A" | "B", [first: number, second: number, score1: number, score2: number][]> = {
  A: [[0, 1, 10, 6], [2, 3, 8, 8], [0, 2, 10, 4], [1, 3, 10, 7], [0, 3, 9, 10], [1, 2, 10, 5]],
  B: [[0, 1, 7, 10], [2, 3, 10, 3], [0, 2, 10, 9], [1, 3, 10, 2], [0, 3, 10, 8], [1, 2, 10, 6]],
};

export function exampleGames(now: Date, language: Language): GamesState {
  const words = WORDS[language];
  const pairId = (pool: "A" | "B", i: number) => `pair-${pool}${i}`;
  const match = (pair1Id: string, pair2Id: string, rest: Omit<Match, "id" | "pair1Id" | "pair2Id">): Match => ({
    id: `${rest.round}-${pair1Id}-${pair2Id}`, pair1Id, pair2Id, ...rest,
  });
  return {
    scoresVisible: true,
    teams: TEAMS.map(([id, color, emoji], i) => ({ id, name: words.teams[i], color, emoji })),
    categories: CATEGORIES.map(([id, emoji, presets], i) => ({ id, label: words.categories[i], emoji, presets })),
    entries: ENTRIES.map(([teamId, categoryId, points, hours], i) => ({
      id: `entry-${i}`, teamId, categoryId, points, description: words.reasons[i],
      createdAt: new Date(now.getTime() - hours * 3_600_000).toISOString(),
    })),
    pairs: (["A", "B"] as const).flatMap((pool, p) =>
      TEAMS.map(([teamId], i) => ({ id: pairId(pool, i), name: words.pairs[p * 4 + i], teamId, pool }))
    ),
    matches: [
      ...(["A", "B"] as const).flatMap((pool) =>
        POOL_SCORES[pool].map(([a, b, score1, score2]) =>
          match(pairId(pool, a), pairId(pool, b), { score1, score2, round: "pool", completed: true })
        )
      ),
      match(pairId("A", 0), pairId("B", 0), { score1: 10, score2: 8, round: "semi", completed: true }),
      match(pairId("B", 1), pairId("A", 1), { score1: 0, score2: 0, round: "semi", completed: false }),
    ],
    bingo: exampleBingo(language),
  };
}
