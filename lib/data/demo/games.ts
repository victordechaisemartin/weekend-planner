import type { DemoState } from "@/lib/example/weekend";
import { DataError } from "../clean";
import {
  cleanCategory,
  cleanEntry,
  cleanMatch,
  cleanPair,
  cleanSquare,
  cleanTeam,
  type GamesSource,
  type MatchDraft,
} from "../games";

/** Teams, points, tournament and bingo, with the same rules as the database */
export function createGames(demo: {
  weekend: () => DemoState;
  change: (next: Partial<DemoState>) => void;
  isAdmin: () => boolean;
  requireAdmin: () => void;
  now: () => Date;
  subscribe: (onChange: () => void) => () => void;
}): GamesSource {
  const { weekend, change, isAdmin, requireAdmin, now, subscribe } = demo;
  const isOpen = () => weekend().scoresVisible || isAdmin();

  type Table = "teams" | "categories" | "entries" | "pairs" | "matches";
  function requireRow(table: Table, id: string) {
    const rows: { id: string }[] = weekend()[table];
    if (!rows.some((row) => row.id === id)) throw new DataError("not_found");
  }
  const add = <T extends object>(rows: (T & { id: string })[], draft: T) => [
    ...rows,
    { id: crypto.randomUUID(), ...draft },
  ];
  const edit = <T extends { id: string }>(rows: T[], id: string, draft: Omit<T, "id">) =>
    rows.map((row) => (row.id === id ? { ...row, ...draft } : row));
  const without = <T extends { id: string }>(rows: T[], id: string) =>
    rows.filter((row) => row.id !== id);

  function cleanNewMatch(draft: MatchDraft) {
    const match = cleanMatch(draft);
    requireRow("pairs", match.pair1Id);
    requireRow("pairs", match.pair2Id);
    return match;
  }

  return {
    scores: {
      async get() {
        const { scoresVisible: visible, teams, categories, entries } = weekend();
        return {
          visible,
          teams,
          categories,
          entries: isOpen()
            ? [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            : [],
        };
      },
      async setVisible(visible) {
        requireAdmin();
        change({ scoresVisible: visible });
      },
      async add(draft) {
        requireAdmin();
        const entry = { ...cleanEntry(draft), createdAt: now().toISOString() };
        requireRow("teams", entry.teamId);
        requireRow("categories", entry.categoryId);
        change({ entries: add(weekend().entries, entry) });
      },
      async remove(id) {
        requireAdmin();
        requireRow("entries", id);
        change({ entries: without(weekend().entries, id) });
      },
      subscribe,
    },

    teams: {
      async add(draft) {
        requireAdmin();
        change({ teams: add(weekend().teams, cleanTeam(draft)) });
      },
      async update(id, draft) {
        requireAdmin();
        requireRow("teams", id);
        change({ teams: edit(weekend().teams, id, cleanTeam(draft)) });
      },
      async remove(id) {
        requireAdmin();
        requireRow("teams", id);
        const { teams, entries, pairs, matches } = weekend();
        const gone = pairs.filter((p) => p.teamId === id).map((p) => p.id);
        change({
          teams: without(teams, id),
          entries: entries.filter((e) => e.teamId !== id),
          pairs: pairs.filter((p) => p.teamId !== id),
          matches: matches.filter((m) => !gone.includes(m.pair1Id) && !gone.includes(m.pair2Id)),
        });
      },
    },

    categories: {
      async add(draft) {
        requireAdmin();
        change({ categories: add(weekend().categories, cleanCategory(draft)) });
      },
      async update(id, draft) {
        requireAdmin();
        requireRow("categories", id);
        change({ categories: edit(weekend().categories, id, cleanCategory(draft)) });
      },
      async remove(id) {
        requireAdmin();
        requireRow("categories", id);
        if (weekend().entries.some((e) => e.categoryId === id)) throw new DataError("in_use");
        change({ categories: without(weekend().categories, id) });
      },
    },

    tournament: {
      async get() {
        const { pairs, matches } = weekend();
        return isOpen() ? { pairs, matches } : { pairs: [], matches: [] };
      },
      async addPair(draft) {
        requireAdmin();
        const pair = cleanPair(draft);
        requireRow("teams", pair.teamId);
        change({ pairs: add(weekend().pairs, pair) });
      },
      async updatePair(id, draft) {
        requireAdmin();
        requireRow("pairs", id);
        const pair = cleanPair(draft);
        requireRow("teams", pair.teamId);
        change({ pairs: edit(weekend().pairs, id, pair) });
      },
      async removePair(id) {
        requireAdmin();
        requireRow("pairs", id);
        change({
          pairs: without(weekend().pairs, id),
          matches: weekend().matches.filter((m) => m.pair1Id !== id && m.pair2Id !== id),
        });
      },
      async addMatch(draft) {
        requireAdmin();
        change({ matches: add(weekend().matches, cleanNewMatch(draft)) });
      },
      async updateMatch(id, draft) {
        requireAdmin();
        requireRow("matches", id);
        change({ matches: edit(weekend().matches, id, cleanNewMatch(draft)) });
      },
      async removeMatch(id) {
        requireAdmin();
        requireRow("matches", id);
        change({ matches: without(weekend().matches, id) });
      },
      subscribe,
    },

    bingo: {
      async list() {
        return isOpen() ? [...weekend().bingo].sort((a, b) => a.position - b.position) : [];
      },
      async save(squares) {
        requireAdmin();
        const clean = squares.map(cleanSquare);
        const kept = weekend().bingo.filter((s) => !clean.some((c) => c.position === s.position));
        change({ bingo: [...kept, ...clean] });
      },
      async clear(position) {
        requireAdmin();
        change({ bingo: weekend().bingo.filter((s) => s.position !== position) });
      },
      subscribe,
    },
  };
}
