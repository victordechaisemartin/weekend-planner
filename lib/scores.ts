import type { Entry, Team } from "@/lib/data/games";

export type Ranked = { team: Team; total: number; rank: number };

/** Teams with the same points share a rank, and the next one is skipped: 1, 1, 3. */
export function ranking(teams: Team[], entries: Entry[]): Ranked[] {
  const totals = teams
    .map((team) => ({
      team,
      total: entries.reduce((sum, e) => sum + (e.teamId === team.id ? e.points : 0), 0),
    }))
    .sort((a, b) => b.total - a.total || a.team.name.localeCompare(b.team.name));
  return totals.map((t) => ({ ...t, rank: 1 + totals.filter((o) => o.total > t.total).length }));
}
