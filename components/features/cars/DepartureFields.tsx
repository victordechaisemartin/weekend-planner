"use client";

import { TextField } from "@/components/ui/form";
import { ADDRESS_MAX } from "@/lib/data";
import { t } from "@/lib/i18n";

/** Where and when someone leaves. Shared by cars and bikes. */
export function AddressField({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <TextField
        label={t.travel.from}
        placeholder={t.travel.fromExample}
        maxLength={ADDRESS_MAX}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
      />
      <p className="mt-1.5 text-xs leading-snug text-charcoal/70">{t.travel.fromHelp}</p>
    </div>
  );
}

export function DateAndTime({
  date,
  time,
  error,
  onChange,
}: {
  date: string;
  time: string;
  error?: string;
  onChange: (change: { date?: string; time?: string }) => void;
}) {
  return (
    <div>
      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          <TextField
            label={t.travel.date}
            type="date"
            value={date}
            onChange={(e) => onChange({ date: e.target.value })}
            className="appearance-none"
          />
        </div>
        <div className="min-w-0 flex-1">
          <TextField
            label={t.travel.time}
            type="time"
            value={time}
            onChange={(e) => onChange({ time: e.target.value })}
            className="appearance-none"
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-semibold text-berry">
          {error}
        </p>
      )}
    </div>
  );
}
