"use client";

import { useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, Stepper, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import Sheet from "@/components/ui/Sheet";
import { ADDRESS_MAX, NOTE_MAX, SEATS_MAX, STOPS_MAX, type Car, type CarDraft } from "@/lib/data";
import { findPlaces } from "@/lib/geocode";
import { t } from "@/lib/i18n";
import { fromInstant, toInstant } from "@/lib/when";
import { weekend } from "@/weekend.config";
import { AddressField, DateAndTime } from "./DepartureFields";

export default function CarForm({
  car,
  startsAt,
  onSave,
  onClose,
}: {
  /** The car to change, or nothing for a new one */
  car?: Car;
  startsAt: string;
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: CarDraft) => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  const [address, setAddress] = useState(car?.from.address ?? "");
  const [seats, setSeats] = useState(car?.seats ?? 3);
  const [when, setWhen] = useState(() =>
    car
      ? fromInstant(car.departsAt, weekend.timeZone)
      : { date: fromInstant(startsAt, weekend.timeZone).date, time: "10:00" }
  );
  const [stops, setStops] = useState(car?.stops.map((s) => s.address) ?? []);
  const [note, setNote] = useState(car?.note ?? "");
  const [checked, setChecked] = useState(false);

  const taken = car?.passengers.length ?? 0;
  const departsAt = toInstant(when.date, when.time, weekend.timeZone);

  async function save() {
    setChecked(true);
    if (!address.trim() || !departsAt) return;
    const wanted = [address, ...stops.filter((s) => s.trim())];
    const [from, ...places] = await findPlaces(wanted, car && [car.from, ...car.stops]);
    await onSave({ seats, from, stops: places, departsAt, note });
  }

  return (
    <Sheet title={car ? t.travel.editCar : t.travel.newCar} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <AddressField
          value={address}
          onChange={setAddress}
          error={checked && !address.trim() ? t.travel.fromMissing : undefined}
        />

        <Stepper
          label={t.travel.seats}
          hint={taken > 0 && seats === taken ? t.travel.seatsTaken(taken) : undefined}
          value={seats}
          min={Math.max(1, taken)}
          max={SEATS_MAX}
          fewer={t.travel.fewerSeats}
          more={t.travel.moreSeats}
          onChange={setSeats}
        />

        <DateAndTime
          {...when}
          onChange={(change) => setWhen({ ...when, ...change })}
          error={checked && !departsAt ? t.travel.dateMissing : undefined}
        />

        <div className="space-y-3">
          {stops.map((stop, i) => (
            <div key={i} className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <TextField
                  label={t.travel.stop(i + 1)}
                  maxLength={ADDRESS_MAX}
                  autoComplete="off"
                  autoFocus={!stop}
                  value={stop}
                  onChange={(e) => setStops(stops.map((s, j) => (j === i ? e.target.value : s)))}
                />
              </div>
              <button
                type="button"
                aria-label={t.travel.removeStop(i + 1)}
                onClick={() => setStops(stops.filter((_, j) => j !== i))}
                className="h-12 w-11 shrink-0 rounded-sticker border-3 border-ink bg-white shadow-sticker press"
              >
                ✕
              </button>
            </div>
          ))}
          {stops.length < STOPS_MAX && (
            <button
              type="button"
              onClick={() => setStops([...stops, ""])}
              className="press rounded-full border-3 border-ink bg-sun px-4 py-2 text-xs font-bold text-ink shadow-sticker"
            >
              {t.travel.addStop}
            </button>
          )}
        </div>

        <TextArea
          label={t.travel.note}
          hint={t.travel.optional}
          placeholder={t.travel.noteExample}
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
