"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, RadioChips, SelectField, SubmitButton, Switch, TextField } from "@/components/ui/form";
import Sheet from "@/components/ui/Sheet";
import {
  GAME_NAME_MAX,
  POINTS_MAX,
  ROUNDS,
  type Match,
  type MatchDraft,
  type Pair,
  type PairDraft,
  type Round,
  type Team,
} from "@/lib/data";
import { t } from "@/lib/i18n";
import { TEAM_COLORS } from "@/lib/teams";
import { poolNames } from "@/lib/tournament";
import { weekend } from "@/weekend.config";

const NO_POOL = "none";

export function PairForm({
  item,
  teams,
  pairs,
  onSave,
  onClose,
}: {
  /** The pair to change, or nothing for a new one */
  item?: Pair;
  teams: Team[];
  pairs: Pair[];
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: PairDraft) => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  const pools = poolNames(weekend.tournament?.pools ?? 1, pairs);
  const [name, setName] = useState(item?.name ?? "");
  const [teamId, setTeamId] = useState(item?.teamId ?? null);
  const [pool, setPool] = useState(item ? (item.pool ?? NO_POOL) : pools[0]);
  const [checked, setChecked] = useState(false);

  async function save() {
    setChecked(true);
    if (!name.trim() || !teamId) return;
    await onSave({ name, teamId, pool: pool === NO_POOL ? null : pool });
  }

  return (
    <Sheet title={item ? t.tournament.editPairTitle : t.tournament.newPair} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <TextField
          label={t.scores.name}
          placeholder={t.tournament.pairExample}
          maxLength={GAME_NAME_MAX}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={checked && !name.trim() ? t.scores.nameMissing : undefined}
        />
        <RadioChips
          label={t.scores.team}
          value={teamId}
          onChange={setTeamId}
          error={checked && !teamId ? t.scores.chooseTeam : undefined}
          options={teams.map((team) => ({
            value: team.id,
            label: `${team.emoji} ${team.name}`,
            style: { background: TEAM_COLORS[team.color].bg, color: TEAM_COLORS[team.color].text },
          }))}
        />
        <RadioChips
          label={t.tournament.pools}
          value={pool}
          onChange={setPool}
          options={[
            ...pools.map((name) => ({ value: name, label: t.tournament.pool(name) })),
            { value: NO_POOL, label: t.tournament.noPool },
          ]}
        />
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.scores.saving : t.scores.save}</SubmitButton>
      </form>
    </Sheet>
  );
}

/** "10" → 10, or null when it is not a usable score */
const readScore = (text: string): number | null =>
  /^\d+$/.test(text.trim()) && Number(text) <= POINTS_MAX ? Number(text) : null;

export function MatchForm({
  item,
  pairs,
  onSave,
  onClose,
}: {
  /** The match to change, or nothing for a new one */
  item?: Match;
  pairs: Pair[];
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: MatchDraft) => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  const [round, setRound] = useState<Round>(item?.round ?? "pool");
  const [pair1Id, setPair1] = useState(item?.pair1Id ?? "");
  const [pair2Id, setPair2] = useState(item?.pair2Id ?? "");
  const [played, setPlayed] = useState(item?.completed ?? true);
  const [text1, setText1] = useState(item?.completed ? String(item.score1) : "");
  const [text2, setText2] = useState(item?.completed ? String(item.score2) : "");
  const [checked, setChecked] = useState(false);

  const pair1 = pairs.find((p) => p.id === pair1Id);
  const pair2 = pairs.find((p) => p.id === pair2Id);
  const [score1, score2] = [readScore(text1), readScore(text2)];

  const pairProblem =
    !pair1 || !pair2 || pair1 === pair2
      ? t.tournament.choosePairs
      : round === "pool" && (!pair1.pool || pair1.pool !== pair2.pool)
        ? t.tournament.chooseSamePool
        : null;
  const scoreProblem = !played
    ? null
    : score1 === null || score2 === null
      ? t.tournament.scoreInvalid
      : round !== "pool" && score1 === score2
        ? t.errors.needs_winner
        : null;

  async function save() {
    setChecked(true);
    if (pairProblem || scoreProblem) return;
    await onSave({ pair1Id, pair2Id, round, completed: played, score1: score1 ?? 0, score2: score2 ?? 0 });
  }

  const options = [
    { value: "", label: t.tournament.choose },
    ...pairs.map((p) => ({
      value: p.id,
      label: round === "pool" && p.pool ? `${p.name} (${t.tournament.pool(p.pool)})` : p.name,
    })),
  ];

  return (
    <Sheet title={item ? t.tournament.editMatchTitle : t.tournament.newMatch} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <RadioChips
          label={t.tournament.round}
          value={round}
          onChange={setRound}
          options={ROUNDS.map((r) => ({ value: r, label: t.tournament.oneRound[r] }))}
        />
        <SelectField label={t.tournament.first} options={options} value={pair1Id} onChange={setPair1} />
        <SelectField label={t.tournament.second} options={options} value={pair2Id} onChange={setPair2} />
        {checked && pairProblem && <FormError>{pairProblem}</FormError>}

        <Switch
          label={t.tournament.played}
          hint={played ? undefined : t.tournament.playedHint}
          checked={played}
          onChange={setPlayed}
        />
        {played && (
          <div className="flex items-end gap-3">
            {[
              { pair: pair1, name: t.tournament.first, text: text1, set: setText1 },
              { pair: pair2, name: t.tournament.second, text: text2, set: setText2 },
            ].map(({ pair, name, text, set }) => (
              <div key={name} className="min-w-0 flex-1">
                <TextField
                  label={t.tournament.scoreOf(pair?.name ?? name)}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={text}
                  onChange={(e) => set(e.target.value)}
                  className="text-center text-xl font-bold"
                />
              </div>
            ))}
          </div>
        )}
        {checked && scoreProblem && <FormError>{scoreProblem}</FormError>}
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.scores.saving : t.scores.save}</SubmitButton>
      </form>
    </Sheet>
  );
}
