"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { explain, t } from "@/lib/i18n";
import { PHOTO_TYPES } from "@/lib/data";
import { shrinkPhoto } from "@/lib/photo";

const button = "rounded-full border border-charcoal/30 px-4 py-2 text-xs font-semibold text-charcoal hover:bg-pink/15";

/** Chooses a picture from the phone or computer, and shows it. */
export default function PhotoField({
  label,
  current,
  photo,
  onChange,
}: {
  label: string;
  /** The picture that is saved already */
  current: string | null;
  /** The choice made here: a new picture, null to remove it, or nothing yet */
  photo: Blob | null | undefined;
  onChange: (photo: Blob | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  const shown = photo === undefined ? current : preview;

  async function read(file: File | undefined) {
    if (!file) return;
    setError("");
    setReading(true);
    try {
      onChange(await shrinkPhoto(file));
    } catch (e) {
      setError(explain(e));
    } finally {
      setReading(false);
      // So that choosing the same file again is noticed.
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal/70">{label}</p>
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-lavender/40 text-2xl">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="h-full w-full object-cover" />
          ) : (
            <span aria-hidden>📷</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept={PHOTO_TYPES.join(",")}
            aria-label={label}
            tabIndex={-1}
            className="hidden"
            onChange={(e) => void read(e.target.files?.[0])}
          />
          <button type="button" disabled={reading} onClick={() => input.current?.click()} className={button}>
            {reading ? t.lineup.readingPhoto : shown ? t.lineup.changePhoto : t.lineup.choosePhoto}
          </button>
          {shown && !reading && (
            <button type="button" onClick={() => onChange(null)} className={button}>
              {t.lineup.removePhoto}
            </button>
          )}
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
