"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, LevelBar, Stepper, SubmitButton, Switch, TextField } from "@/components/ui/form";
import Sheet from "@/components/ui/Sheet";
import { CAPACITY_MAX, PLACE_NAME_MAX, type SleepingDraft, type SleepingPlace } from "@/lib/data";
import { t } from "@/lib/i18n";
import { SLEEPING_EMOJI } from "@/lib/sleeping";
import type { SleepingKind } from "@/lib/weekend";

export default function SleepingForm({
  place,
  kinds,
  myPlace,
  onSave,
  onClose,
}: {
  /** The place to change, or nothing for a new one */
  place?: SleepingPlace;
  /** What this person may add */
  kinds: SleepingKind[];
  /** Where this person sleeps now */
  myPlace?: SleepingPlace;
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: SleepingDraft, hostSleepsHere: boolean) => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  // A kind that has left the settings file stays available to the places that have it.
  const choices = place && !kinds.includes(place.kind) ? [...kinds, place.kind] : kinds;
  const [kind, setKind] = useState(place?.kind ?? kinds[0]);
  const [name, setName] = useState(place?.name ?? "");
  const [capacity, setCapacity] = useState(place?.capacity ?? 2);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [checked, setChecked] = useState(false);

  const taken = place?.sleepers.length ?? 0;
  // Until they say so: admins add rooms for others, and people with a bed may be lending a tent.
  const sleepsHere = answer ?? (kind !== "room" && !myPlace);

  async function save() {
    setChecked(true);
    if (!name.trim()) return;
    await onSave({ name, kind, capacity }, sleepsHere);
  }

  return (
    <Sheet title={place ? t.sleeping.edit : t.sleeping.newTitle} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        {choices.length > 1 && (
          <LevelBar
            label={t.sleeping.kind}
            levels={choices.map((k) => `${SLEEPING_EMOJI[k]} ${t.sleeping.kinds[k]}`)}
            value={choices.indexOf(kind)}
            onChange={(i) => setKind(choices[i])}
          />
        )}

        <TextField
          label={t.sleeping.name}
          placeholder={t.sleeping.nameExample}
          maxLength={PLACE_NAME_MAX}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={checked && !name.trim() ? t.sleeping.nameMissing : undefined}
        />

        <Stepper
          label={t.sleeping.capacity}
          hint={taken > 0 && capacity === taken ? t.sleeping.capacityTaken(taken) : undefined}
          value={capacity}
          min={Math.max(1, taken)}
          max={CAPACITY_MAX}
          fewer={t.sleeping.fewer}
          more={t.sleeping.more}
          onChange={setCapacity}
        />

        {!place && (
          <Switch
            label={t.sleeping.iSleepHere}
            hint={sleepsHere && myPlace ? t.sleeping.confirmMove(myPlace.name) : undefined}
            checked={sleepsHere}
            onChange={setAnswer}
          />
        )}

        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.sleeping.saving : t.sleeping.save}</SubmitButton>
      </form>
    </Sheet>
  );
}
