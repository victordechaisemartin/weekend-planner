import type { Match, Pair } from "@/lib/data/games";

export type Standing = {
  pair: Pair;
  wins: number;
  draws: number;
  losses: number;
  /** Points scored minus points let in */
  difference: number;
  scored: number;
};

const LETTERS = "ABCDEFGH";

/** The pools of the settings file, and any other that pairs are still in */
export function poolNames(count: number, pairs: Pair[]): string[] {
  return [...LETTERS].filter((name, i) => i < count || pairs.some((p) => p.pool === name));
}

export function winnerId(match: Match): string | null {
  if (!match.completed || match.score1 === match.score2) return null;
  return match.score1 > match.score2 ? match.pair1Id : match.pair2Id;
}

/** Pool matches between two pairs of this pool */
export function poolMatches(pool: string, pairs: Pair[], matches: Match[]): Match[] {
  const inside = new Set(pairs.filter((p) => p.pool === pool).map((p) => p.id));
  return matches.filter(
    (m) => m.round === "pool" && inside.has(m.pair1Id) && inside.has(m.pair2Id)
  );
}

/**
 * A win counts twice as much as a draw. Then comes the difference, then the
 * points scored.
 */
export function standings(pool: string, pairs: Pair[], matches: Match[]): Standing[] {
  const played = poolMatches(pool, pairs, matches).filter((m) => m.completed);
  const value = (s: Standing) => 2 * s.wins + s.draws;
  return pairs
    .filter((p) => p.pool === pool)
    .map((pair) => {
      const standing: Standing = { pair, wins: 0, draws: 0, losses: 0, difference: 0, scored: 0 };
      for (const m of played) {
        if (m.pair1Id !== pair.id && m.pair2Id !== pair.id) continue;
        const [own, other] = m.pair1Id === pair.id ? [m.score1, m.score2] : [m.score2, m.score1];
        if (own > other) standing.wins++;
        else if (own < other) standing.losses++;
        else standing.draws++;
        standing.difference += own - other;
        standing.scored += own;
      }
      return standing;
    })
    .sort(
      (a, b) =>
        value(b) - value(a) ||
        b.difference - a.difference ||
        b.scored - a.scored ||
        a.pair.name.localeCompare(b.pair.name)
    );
}
