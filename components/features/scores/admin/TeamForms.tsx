"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, RadioChips, SubmitButton, TextField } from "@/components/ui/form";
import Sheet from "@/components/ui/Sheet";
import {
  GAME_NAME_MAX,
  POINTS_MAX,
  type Category,
  type CategoryDraft,
  type Team,
  type TeamDraft,
} from "@/lib/data";
import { t } from "@/lib/i18n";
import { TEAM_COLOR_NAMES, TEAM_COLORS } from "@/lib/teams";

type Props<T, Draft> = {
  /** What to change, or nothing for a new one */
  item?: T;
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: Draft) => Promise<void>;
  onClose: () => void;
};

export function TeamForm({ item, onSave, onClose }: Props<Team, TeamDraft>) {
  const { busy, error, onSubmit } = useAction();
  const [name, setName] = useState(item?.name ?? "");
  const [emoji, setEmoji] = useState(item?.emoji ?? "");
  const [color, setColor] = useState(item?.color ?? TEAM_COLOR_NAMES[0]);
  const [checked, setChecked] = useState(false);

  async function save() {
    setChecked(true);
    if (name.trim()) await onSave({ name, emoji, color });
  }

  return (
    <Sheet title={item ? t.scores.editTeamTitle : t.scores.newTeam} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <NameAndEmoji
          name={name}
          emoji={emoji}
          example={t.scores.teamExample}
          missing={checked && !name.trim()}
          onName={setName}
          onEmoji={setEmoji}
        />
        <RadioChips
          label={t.scores.color}
          value={color}
          onChange={setColor}
          options={TEAM_COLOR_NAMES.map((c) => ({
            value: c,
            label: t.scores.colors[c],
            style: { background: TEAM_COLORS[c].bg, color: TEAM_COLORS[c].text },
          }))}
        />
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.scores.saving : t.scores.save}</SubmitButton>
      </form>
    </Sheet>
  );
}

/** "5, 10, 15" → [5, 10, 15], or null when something is not a usable number */
function readPresets(text: string): number[] | null {
  const parts = text.split(/[,;\s]+/).filter(Boolean).map(Number);
  const usable = parts.every((n) => Number.isInteger(n) && n !== 0 && Math.abs(n) <= POINTS_MAX);
  return parts.length > 0 && usable ? parts : null;
}

export function CategoryForm({ item, onSave, onClose }: Props<Category, CategoryDraft>) {
  const { busy, error, onSubmit } = useAction();
  const [label, setLabel] = useState(item?.label ?? "");
  const [emoji, setEmoji] = useState(item?.emoji ?? "");
  const [text, setText] = useState(item?.presets.join(", ") ?? "");
  const [checked, setChecked] = useState(false);
  const presets = readPresets(text);

  async function save() {
    setChecked(true);
    if (label.trim() && presets) await onSave({ label, emoji, presets });
  }

  return (
    <Sheet title={item ? t.scores.editCategoryTitle : t.scores.newCategory} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <NameAndEmoji
          name={label}
          emoji={emoji}
          example={t.scores.categoryExample}
          missing={checked && !label.trim()}
          onName={setLabel}
          onEmoji={setEmoji}
        />
        <TextField
          label={t.scores.presets}
          placeholder={t.scores.presetsExample}
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          error={checked && !presets ? t.scores.presetsInvalid : undefined}
        />
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.scores.saving : t.scores.save}</SubmitButton>
      </form>
    </Sheet>
  );
}

function NameAndEmoji({
  name,
  emoji,
  example,
  missing,
  onName,
  onEmoji,
}: {
  name: string;
  emoji: string;
  example: string;
  missing: boolean;
  onName: (name: string) => void;
  onEmoji: (emoji: string) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <TextField
          label={t.scores.name}
          placeholder={example}
          maxLength={GAME_NAME_MAX}
          autoComplete="off"
          value={name}
          onChange={(e) => onName(e.target.value)}
          error={missing ? t.scores.nameMissing : undefined}
        />
      </div>
      <div className="w-20 shrink-0">
        <TextField
          label={t.scores.emoji}
          placeholder="🌻"
          maxLength={8}
          autoComplete="off"
          value={emoji}
          onChange={(e) => onEmoji(e.target.value)}
          className="text-center"
        />
      </div>
    </div>
  );
}
