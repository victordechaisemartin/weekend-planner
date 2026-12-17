"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import { FormError, RadioChips, SelectField, SubmitButton, TextField } from "@/components/ui/form";
import type { useChanges } from "@/components/ui/useChanges";
import { data, DESCRIPTION_MAX, POINTS_MAX, type Scores } from "@/lib/data";
import { t } from "@/lib/i18n";
import { TEAM_COLORS } from "@/lib/teams";
import { cn } from "@/lib/utils";
import EntryRow, { signed } from "../EntryRow";

type Changes = Pick<ReturnType<typeof useChanges>, "busy" | "run" | "save">;

export default function PointsAdmin({ scores, changes }: { scores: Scores; changes: Changes }) {
  const { teams, categories, entries } = scores;
  const [removing, setRemoving] = useState<string | null>(null);
  const teamOf = (id: string) => teams.find((x) => x.id === id);

  return (
    <div className="space-y-8">
      <section className="space-y-5 rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-bold text-charcoal">{t.scores.addPoints} 🏆</h2>
        {teams.length > 0 && categories.length > 0 ? (
          <PointsForm scores={scores} changes={changes} />
        ) : (
          <p className="text-sm text-charcoal/80">{t.scores.needTeams}</p>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="px-1 font-bold text-charcoal">{t.scores.history}</h2>
        {entries.length === 0 && <p className="px-1 text-sm text-charcoal/70">{t.scores.noEntries}</p>}
        <ul className="overflow-hidden rounded-3xl bg-white shadow-sm">
          {entries.map((entry) => {
            const team = teamOf(entry.teamId);
            return (
              <EntryRow
                key={entry.id}
                entry={entry}
                team={team}
                category={categories.find((x) => x.id === entry.categoryId)}
                action={
                  <button
                    type="button"
                    aria-label={t.scores.removeEntry(`${team?.name} ${signed(entry.points)}`)}
                    onClick={() => setRemoving(entry.id)}
                    className="h-9 w-9 shrink-0 rounded-full bg-charcoal/10 text-sm"
                  >
                    🗑️
                  </button>
                }
              >
                {removing === entry.id && (
                  <ConfirmPanel
                    question={t.scores.confirmRemoveEntry}
                    yes={t.scores.confirmDelete}
                    busy={changes.busy}
                    onYes={() => changes.run(() => data.scores.remove(entry.id), t.scores.entryRemoved)}
                    onCancel={() => setRemoving(null)}
                  />
                )}
              </EntryRow>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function PointsForm({ scores: { teams, categories }, changes }: { scores: Scores; changes: Changes }) {
  const { busy, error, onSubmit } = useAction();
  const [teamId, setTeamId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState(categories[0].id);
  // Text, so that "-" can be typed on the way to "-5"
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [checked, setChecked] = useState(false);

  const team = teams.find((x) => x.id === teamId);
  const category = categories.find((x) => x.id === categoryId) ?? categories[0];
  const points = Number(amount);
  const amountIsUsable =
    amount.trim() !== "" && Number.isInteger(points) && points !== 0 && Math.abs(points) <= POINTS_MAX;

  async function give() {
    setChecked(true);
    if (!team || !amountIsUsable) return;
    const draft = { teamId: team.id, categoryId: category.id, points, description };
    await changes.save(
      () => data.scores.add(draft),
      t.scores.given(team.name, signed(points)),
      () => {
        // The team and category stay: several results often come in a row.
        setAmount("");
        setDescription("");
        setChecked(false);
      }
    );
  }

  return (
    <form noValidate onSubmit={onSubmit(give)} className="space-y-5">
      <RadioChips
        label={t.scores.team}
        value={team?.id ?? null}
        onChange={setTeamId}
        error={checked && !team ? t.scores.chooseTeam : undefined}
        options={teams.map(({ id, name, emoji, color }) => ({
          value: id,
          label: `${emoji} ${name}`,
          style: { background: TEAM_COLORS[color].bg, color: TEAM_COLORS[color].text },
        }))}
      />
      <SelectField
        label={t.scores.category}
        value={category.id}
        onChange={setCategoryId}
        options={categories.map((c) => ({ value: c.id, label: `${c.emoji} ${c.label}` }))}
      />
      <div className="space-y-3">
        <div role="group" aria-label={t.scores.amount} className="flex flex-wrap gap-2">
          {category.presets.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={amount === String(preset)}
              onClick={() => setAmount(String(preset))}
              className={cn(
                "min-w-16 flex-1 rounded-full border px-3 py-2.5 text-sm font-bold text-charcoal",
                amount === String(preset) ? "border-pink bg-pink" : "border-charcoal/20 bg-white"
              )}
            >
              {t.scores.points(preset)}
            </button>
          ))}
        </div>
        <TextField
          label={t.scores.otherAmount}
          hint={t.scores.otherHint}
          type="number"
          step={1}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={checked && !amountIsUsable ? t.scores.chooseAmount : undefined}
        />
      </div>
      <TextField
        label={t.scores.description}
        hint={t.scores.optional}
        placeholder={t.scores.descriptionExample}
        maxLength={DESCRIPTION_MAX}
        autoComplete="off"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      {error && <FormError>{error}</FormError>}
      <SubmitButton disabled={busy}>{busy ? t.scores.saving : t.scores.give}</SubmitButton>
    </form>
  );
}
