"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, RadioChips, SubmitButton, Switch, TextField } from "@/components/ui/form";
import PastelButton from "@/components/ui/PastelButton";
import Sheet from "@/components/ui/Sheet";
import type { useChanges } from "@/components/ui/useChanges";
import { data, DIFFICULTIES, SQUARE_MAX, type BingoSquare } from "@/lib/data";
import { exampleBingo } from "@/lib/example/bingo";
import { t } from "@/lib/i18n";
import { weekend } from "@/weekend.config";
import BingoCard from "../BingoCard";

type Changes = Pick<ReturnType<typeof useChanges>, "busy" | "run" | "save">;

export default function BingoAdmin({ squares, changes }: { squares: BingoSquare[]; changes: Changes }) {
  const { busy, run, save } = changes;
  const [open, setOpen] = useState<number | null>(null);
  const close = () => setOpen(null);
  const missing = exampleBingo(weekend.language).filter(
    (example) => !squares.some((s) => s.position === example.position)
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-charcoal/80">{t.bingo.help}</p>
      <BingoCard squares={squares} onPick={setOpen} />
      {missing.length > 0 && (
        <PastelButton
          fullWidth
          variant="lavender"
          disabled={busy}
          onClick={() => run(() => data.bingo.save(missing), t.bingo.filled)}
        >
          {t.bingo.fill(missing.length)}
        </PastelButton>
      )}
      {open !== null && (
        <SquareForm
          position={open}
          square={squares.find((s) => s.position === open)}
          onClose={close}
          onSave={(square) => save(() => data.bingo.save([square]), t.bingo.saved, close)}
          onClear={() => save(() => data.bingo.clear(open), t.bingo.cleared, close)}
        />
      )}
    </div>
  );
}

function SquareForm({
  position,
  square,
  onSave,
  onClear,
  onClose,
}: {
  position: number;
  /** What is in the square, if anything */
  square?: BingoSquare;
  /** Both throw when saving fails, so that the form stays open */
  onSave: (square: BingoSquare) => Promise<void>;
  onClear: () => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  const [label, setLabel] = useState(square?.label ?? "");
  const [difficulty, setDifficulty] = useState(square?.difficulty ?? "easy");
  const [isBonus, setIsBonus] = useState(square?.isBonus ?? false);
  const [checked, setChecked] = useState(false);

  async function save() {
    setChecked(true);
    if (label.trim()) await onSave({ position, label, difficulty, isBonus });
  }

  return (
    <Sheet title={t.bingo.square(position + 1)} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <TextField
          label={t.bingo.challenge}
          placeholder={t.bingo.challengeExample}
          maxLength={SQUARE_MAX}
          autoComplete="off"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          error={checked && !label.trim() ? t.bingo.challengeMissing : undefined}
        />
        <Switch label={t.bingo.bonus} hint={t.bingo.bonusHint} checked={isBonus} onChange={setIsBonus} />
        {!isBonus && (
          <RadioChips
            label={t.bingo.level}
            value={difficulty}
            onChange={setDifficulty}
            options={DIFFICULTIES.map((level) => ({ value: level, label: t.bingo.levels[level] }))}
          />
        )}
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.scores.saving : t.scores.save}</SubmitButton>
        {square && (
          <button
            type="button"
            disabled={busy}
            onClick={(e) => void onSubmit(onClear)(e as never)}
            className="w-full py-1 text-sm text-charcoal underline underline-offset-2"
          >
            {t.bingo.clear}
          </button>
        )}
      </form>
    </Sheet>
  );
}
