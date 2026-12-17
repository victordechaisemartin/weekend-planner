"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import Sheet from "@/components/ui/Sheet";
import { MODEL_MAX, NOTE_MAX, type Bike, type BikeDraft } from "@/lib/data";
import { findPlaces } from "@/lib/geocode";
import { t } from "@/lib/i18n";
import { fromInstant, toInstant } from "@/lib/when";
import { weekend } from "@/weekend.config";
import { AddressField, DateAndTime } from "./DepartureFields";

export default function BikeForm({
  bike,
  startsAt,
  onSave,
  onClose,
}: {
  /** The bike to change, or nothing for a new one */
  bike?: Bike;
  startsAt: string;
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: BikeDraft) => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  const [address, setAddress] = useState(bike?.from?.address ?? "");
  const [when, setWhen] = useState(() => {
    if (!bike) return { date: fromInstant(startsAt, weekend.timeZone).date, time: "09:00" };
    return bike.departsAt
      ? fromInstant(bike.departsAt, weekend.timeZone)
      : { date: "", time: "" };
  });
  const [model, setModel] = useState(bike?.model ?? "");
  const [note, setNote] = useState(bike?.note ?? "");
  const [checked, setChecked] = useState(false);

  // Cyclists may not know when they leave: an empty date is fine, half of one is not.
  const undecided = !when.date && !when.time;
  const departsAt = toInstant(when.date, when.time, weekend.timeZone);
  const dateIsUsable = undecided || departsAt !== null;

  async function save() {
    setChecked(true);
    if (!address.trim() || !dateIsUsable) return;
    const [from] = await findPlaces([address], bike?.from ? [bike.from] : []);
    await onSave({ from, departsAt, model, note });
  }

  return (
    <Sheet title={bike ? t.travel.editBike : t.travel.newBike} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <AddressField
          value={address}
          onChange={setAddress}
          error={checked && !address.trim() ? t.travel.fromMissing : undefined}
        />
        <DateAndTime
          {...when}
          onChange={(change) => setWhen({ ...when, ...change })}
          error={checked && !dateIsUsable ? t.travel.dateTogether : undefined}
        />
        <TextField
          label={t.travel.model}
          hint={t.travel.modelHint}
          placeholder={t.travel.modelExample}
          maxLength={MODEL_MAX}
          value={model}
          onChange={(e) => setModel(e.target.value)}
        />
        <TextArea
          label={t.travel.note}
          hint={t.travel.optional}
          placeholder={t.travel.bikeNoteExample}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.travel.saving : t.travel.save}</SubmitButton>
      </form>
    </Sheet>
  );
}
