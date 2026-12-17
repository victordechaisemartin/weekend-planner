import type { SupabaseClient } from "@supabase/supabase-js";
import type { DataError } from "../clean";
import {
  cleanCategory,
  cleanEntry,
  cleanMatch,
  cleanPair,
  cleanSquare,
  cleanTeam,
  type BingoSquare,
  type Category,
  type Entry,
  type GamesSource,
  type Match,
  type MatchDraft,
  type Pair,
  type PairDraft,
  type Team,
} from "../games";
import type { Subscribe } from "../types";

type Answer<T> = { data: T; error: null } | { data: null; error: { code?: string; message: string } };
type GameTable =
  | "teams"
  | "score_categories"
  | "score_entries"
  | "tournament_pairs"
  | "tournament_matches";

const pairFields = (draft: PairDraft) => {
  const { name, teamId, pool } = cleanPair(draft);
  return { name, team_id: teamId, pool };
};

/** Teams, points, tournament and bingo */
export function createGames(
  client: SupabaseClient,
  tools: {
    requireMe: () => Promise<string>;
    updateRow: (table: GameTable, id: string, fields: object) => Promise<void>;
    removeRow: (table: GameTable, id: string) => Promise<void>;
    nextOrder: (table: string, column: string) => Promise<number>;
    isVisible: (feature: "scores") => Promise<boolean>;
    setVisible: (feature: "scores", visible: boolean) => Promise<void>;
    listenTo: (channel: string, tables: string[]) => Subscribe;
    toDataError: (error: { code?: string; message: string }) => DataError;
  }
): GamesSource {
  const { requireMe, updateRow, removeRow, nextOrder, listenTo, toDataError } = tools;

  function read<T>({ data, error }: Answer<T>): T {
    if (error) throw toDataError(error);
    return data as T;
  }
  async function insert(table: GameTable, row: object) {
    const { error } = await client.from(table).insert(row);
    if (error) throw toDataError(error);
  }

  /** The pool comes from the pair, so a match cannot land in the wrong one. */
  async function matchFields(draft: MatchDraft) {
    const { pair1Id, pair2Id, score1, score2, round, completed } = cleanMatch(draft);
    let pool: string | null = null;
    if (round === "pool") {
      const pair = await client
        .from("tournament_pairs")
        .select("pool")
        .eq("id", pair1Id)
        .maybeSingle<{ pool: string | null }>();
      if (pair.error) throw toDataError(pair.error);
      pool = pair.data?.pool ?? null;
    }
    return { pair1_id: pair1Id, pair2_id: pair2Id, score1, score2, round, completed, pool };
  }

  return {
    scores: {
      async get() {
        const [visible, teams, categories, entries] = await Promise.all([
          tools.isVisible("scores"),
          client
            .from("teams")
            .select("id, name, color, emoji")
            .order("sort_order")
            .order("id")
            .returns<Team[]>(),
          client
            .from("score_categories")
            .select("id, label, emoji, presets:point_presets")
            .order("sort_order")
            .order("id")
            .returns<Category[]>(),
          client
            .from("score_entries")
            .select("id, teamId:team_id, categoryId:category_id, points, description, createdAt:created_at")
            .order("created_at", { ascending: false })
            .returns<(Omit<Entry, "description"> & { description: string | null })[]>(),
        ]);
        return {
          visible,
          teams: read(teams),
          categories: read(categories),
          entries: read(entries).map((e) => ({ ...e, description: e.description ?? "" })),
        };
      },
      setVisible: (visible) => tools.setVisible("scores", visible),
      async add(draft) {
        const { teamId, categoryId, points, description } = cleanEntry(draft);
        await insert("score_entries", {
          team_id: teamId,
          category_id: categoryId,
          points,
          description: description || null,
          added_by: await requireMe(),
        });
      },
      remove: (id) => removeRow("score_entries", id),
      subscribe: listenTo("scores", ["score_entries", "visibility"]),
    },

    teams: {
      async add(draft) {
        const team = cleanTeam(draft);
        await insert("teams", { ...team, sort_order: await nextOrder("teams", "sort_order") });
      },
      update: async (id, draft) => updateRow("teams", id, cleanTeam(draft)),
      remove: (id) => removeRow("teams", id),
    },

    categories: {
      async add(draft) {
        const { label, emoji, presets } = cleanCategory(draft);
        const sort_order = await nextOrder("score_categories", "sort_order");
        await insert("score_categories", { label, emoji, point_presets: presets, sort_order });
      },
      async update(id, draft) {
        const { label, emoji, presets } = cleanCategory(draft);
        await updateRow("score_categories", id, { label, emoji, point_presets: presets });
      },
      remove: (id) => removeRow("score_categories", id),
    },

    tournament: {
      async get() {
        const [pairs, matches] = await Promise.all([
          client
            .from("tournament_pairs")
            .select("id, name, teamId:team_id, pool")
            .order("created_at")
            .order("id")
            .returns<Pair[]>(),
          client
            .from("tournament_matches")
            .select("id, pair1Id:pair1_id, pair2Id:pair2_id, score1, score2, round, completed")
            .order("created_at")
            .order("id")
            .returns<Match[]>(),
        ]);
        return { pairs: read(pairs), matches: read(matches) };
      },
      addPair: async (draft) => insert("tournament_pairs", pairFields(draft)),
      updatePair: async (id, draft) => updateRow("tournament_pairs", id, pairFields(draft)),
      removePair: (id) => removeRow("tournament_pairs", id),
      addMatch: async (draft) => insert("tournament_matches", await matchFields(draft)),
      updateMatch: async (id, draft) =>
        updateRow("tournament_matches", id, await matchFields(draft)),
      removeMatch: (id) => removeRow("tournament_matches", id),
      subscribe: listenTo("tournament", ["tournament_pairs", "tournament_matches"]),
    },

    bingo: {
      async list() {
        return read(
          await client
            .from("bingo_squares")
            .select("position, label, difficulty, isBonus:is_center")
            .order("position")
            .returns<BingoSquare[]>()
        );
      },
      async save(squares) {
        const rows = squares
          .map(cleanSquare)
          .map(({ isBonus, ...square }) => ({ ...square, is_center: isBonus }));
        const { error } = await client.from("bingo_squares").upsert(rows, { onConflict: "position" });
        if (error) throw toDataError(error);
      },
      async clear(position) {
        const { error } = await client.from("bingo_squares").delete().eq("position", position);
        if (error) throw toDataError(error);
      },
      // Admins fill the card before the weekend, so it is not worth a live connection.
      subscribe: () => () => {},
    },
  };
}
