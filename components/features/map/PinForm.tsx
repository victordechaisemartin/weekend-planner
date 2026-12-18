"use client";

import { useId, useState } from "react";
import { useAction } from "@/components/features/account/useAction";
import { FormError, RadioChips, SubmitButton, Switch } from "@/components/ui/form";
import NameAndEmoji from "@/components/ui/NameAndEmoji";
import Sheet from "@/components/ui/Sheet";
import { PIN_COLORS, PIN_NAME_MAX, type Picture, type Pin, type PinColor, type PinDraft } from "@/lib/data";
import { t } from "@/lib/i18n";
import MapPicture, { PinMark, pinStyle } from "./MapPicture";

const COLORS = Object.keys(PIN_COLORS) as PinColor[];

export default function PinForm({
  pin,
  at,
  picture,
  onSave,
  onClose,
}: {
  /** The pin to change, or nothing for a new one */
  pin?: Pin;
  /** Where a new pin goes */
  at: { x: number; y: number };
  picture: Picture;
  /** Throws when saving fails, so that the form stays open with its answers */
  onSave: (draft: PinDraft) => Promise<void>;
  onClose: () => void;
}) {
  const { busy, error, onSubmit } = useAction();
  const [draft, setDraft] = useState<PinDraft>(
    pin ?? { name: "", emoji: "", color: PIN_COLORS.pink, highlighted: false, ...at }
  );
  const [checked, setChecked] = useState(false);
  const set = (change: Partial<PinDraft>) => setDraft({ ...draft, ...change });

  async function save() {
    setChecked(true);
    if (draft.name.trim()) await onSave(draft);
  }

  return (
    <Sheet title={pin ? t.siteMap.editPinTitle : t.siteMap.newPin} onClose={onClose}>
      <form noValidate onSubmit={onSubmit(save)} className="space-y-5">
        <NameAndEmoji
          name={draft.name}
          emoji={draft.emoji}
          maxLength={PIN_NAME_MAX}
          example={t.siteMap.nameExample}
          exampleEmoji="📍"
          missing={checked && !draft.name.trim()}
          onName={(name) => set({ name })}
          onEmoji={(emoji) => set({ emoji })}
        />

        <div className="space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/60">
            {t.siteMap.position}{" "}
            <span className="font-medium normal-case tracking-normal">({t.siteMap.positionHint})</span>
          </p>
          <MapPicture picture={picture} onPick={(x, y) => set({ x, y })} className="rounded-sticker border-3 border-ink">
            <span className="pointer-events-none absolute" style={pinStyle(draft)}>
              <PinMark pin={{ ...draft, emoji: draft.emoji || "📍" }} />
            </span>
          </MapPicture>
          <Slider label={t.siteMap.across} value={draft.x} onChange={(x) => set({ x })} />
          <Slider label={t.siteMap.down} value={draft.y} onChange={(y) => set({ y })} />
        </div>

        <RadioChips
          label={t.siteMap.color}
          value={COLORS.find((c) => PIN_COLORS[c] === draft.color) ?? null}
          onChange={(c) => set({ color: PIN_COLORS[c] })}
          options={COLORS.map((c) => ({
            value: c,
            label: t.siteMap.colors[c],
            style: { background: PIN_COLORS[c] },
          }))}
        />
        <Switch
          label={t.siteMap.highlighted}
          hint={t.siteMap.highlightedHint}
          checked={draft.highlighted}
          onChange={(highlighted) => set({ highlighted })}
        />
        {error && <FormError>{error}</FormError>}
        <SubmitButton disabled={busy}>{busy ? t.siteMap.saving : t.siteMap.save}</SubmitButton>
      </form>
    </Sheet>
  );
}

/** To place the pin with a keyboard, or more finely than with a finger */
function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const id = useId();
  return (
    <div className="flex items-center gap-3 text-xs text-ink/80">
      <label htmlFor={id} className="w-28 shrink-0">
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={1}
        step={0.005}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-8 min-w-0 flex-1 accent-ink"
      />
    </div>
  );
}
