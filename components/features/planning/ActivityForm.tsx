"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, SelectField, SubmitButton, TextField } from "@/components/ui/form";
import Sheet from "@/components/ui/Sheet";
import { ACTIVITY_MAX, TIME_MAX, type Activity, type ActivityDraft } from "@/lib/data";
import { dayName, t } from "@/lib/i18n";
import type { WeekendDay } from "@/lib/weekend";

export default function ActivityForm({
  activity,
  day: firstDay,
  days,
  onSave,
  onClose,
}: {
  /** The activity to change, or nothing for a new one */
  activity?: Activity;
  /** The day to propose for a new one */
  day: number;
  /** The days to choose from */
  days: WeekendDay[];
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: ActivityDraft) => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  const [day, setDay] = useState(activity?.day ?? firstDay);
  const [time, setTime] = useState(activity?.time ?? "");
  const [name, setName] = useState(activity?.name ?? "");
  const [checked, setChecked] = useState(false);

  async function save() {
    setChecked(true);
    if (name.trim()) await onSave({ day, time, name });
  }

  return (
    <Sheet title={activity ? t.planning.editTitle : t.planning.newTitle} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <TextField
          label={t.planning.name}
          placeholder={t.planning.nameExample}
          maxLength={ACTIVITY_MAX}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={checked && !name.trim() ? t.planning.nameMissing : undefined}
        />
        <TextField
          label={t.planning.time}
          hint={t.planning.timeHint}
          placeholder={t.planning.timeExample}
          maxLength={TIME_MAX}
          autoComplete="off"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
        <SelectField
          label={t.planning.day}
          options={days.map((d, i) => ({ value: String(i), label: dayName(d.date) }))}
          value={String(day)}
          onChange={(value) => setDay(Number(value))}
        />
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.planning.saving : t.planning.save}</SubmitButton>
      </form>
    </Sheet>
  );
}
