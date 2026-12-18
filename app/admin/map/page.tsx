"use client";

import { useRef, useState } from "react";
import MapPicture, { PinMark, pinStyle } from "@/components/features/map/MapPicture";
import PinForm from "@/components/features/map/PinForm";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import LoadFailed from "@/components/ui/LoadFailed";
import ManageButtons from "@/components/ui/ManageButtons";
import { useChanges } from "@/components/ui/useChanges";
import { data, PHOTO_TYPES, type Pin } from "@/lib/data";
import { useLive } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { shrinkPlan } from "@/lib/photo";

const MIDDLE = { x: 0.5, y: 0.5 };

export default function AdminMapPage() {
  const site = useLive(data.siteMap.get, data.siteMap.subscribe);
  const { busy, run, save, toast } = useChanges(site.reload);
  /** A pin to change, or the place of a new one */
  const [open, setOpen] = useState<{ pin?: Pin; x: number; y: number } | null>(null);
  /** The id of a pin, or "picture" */
  const [removing, setRemoving] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const close = () => setOpen(null);

  if (!site.value) {
    return site.failed ? (
      <LoadFailed onRetry={site.reload} />
    ) : (
      <div aria-hidden className="h-64 animate-pulse rounded-sticker border-3 border-ink/20 bg-sun/20" />
    );
  }

  const { picture, pins } = site.value;

  async function choose(file: File | undefined) {
    if (!file) return;
    await run(async () => data.siteMap.setPicture(await shrinkPlan(file)), t.siteMap.pictureSaved);
    // So that choosing the same file again is noticed.
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl uppercase text-ink">{t.siteMap.title}</h1>
        <p className="mt-0.5 text-sm text-ink/60">{t.siteMap.intro}</p>
      </div>

      {picture && (
        <>
          <MapPicture picture={picture} onPick={(x, y) => setOpen({ x, y })} className="rounded-sticker border-3 border-ink shadow-sticker">
            {pins.map((pin) => (
              <button
                key={pin.id}
                type="button"
                aria-label={t.siteMap.editPin(pin.name)}
                onClick={(event) => {
                  event.stopPropagation(); // the map below would add a new pin
                  setOpen({ ...pin, pin });
                }}
                className="absolute"
                style={pinStyle(pin)}
              >
                <PinMark pin={pin} />
              </button>
            ))}
          </MapPicture>
          <p className="text-center text-xs text-ink/60">{t.siteMap.tapToAdd}</p>
        </>
      )}

      <div className="sticker space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept={PHOTO_TYPES.join(",")}
            aria-label={t.siteMap.choosePicture}
            tabIndex={-1}
            className="hidden"
            onChange={(e) => void choose(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="press rounded-full border-3 border-ink bg-sun px-4 py-2 text-sm font-bold text-ink shadow-sticker disabled:opacity-40"
          >
            {busy ? t.siteMap.preparing : picture ? t.siteMap.changePicture : t.siteMap.choosePicture}
          </button>
          {picture && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setRemoving("picture")}
              className="rounded-full border-3 border-ink bg-white px-4 py-2 text-sm font-bold text-ink hover:bg-sky disabled:opacity-40"
            >
              {t.siteMap.removePicture}
            </button>
          )}
        </div>
        <p className="text-xs text-ink/60">{t.siteMap.notPrivate}</p>
        {removing === "picture" && picture && (
          <ConfirmPanel
            question={t.siteMap.confirmRemovePicture}
            yes={t.siteMap.confirmYesPicture}
            busy={busy}
            onYes={() => {
              setRemoving(null);
              void run(() => data.siteMap.setPicture(null), t.siteMap.pictureRemoved);
            }}
            onCancel={() => setRemoving(null)}
          />
        )}
      </div>

      {picture && (
        <>
          <button
            type="button"
            onClick={() => setOpen(MIDDLE)}
            className="press w-full rounded-full border-3 border-ink bg-sun py-2.5 text-sm font-bold text-ink shadow-sticker"
          >
            {t.siteMap.addPin}
          </button>
          {pins.length === 0 && <p className="text-center text-sm text-ink/60">{t.siteMap.noPins}</p>}
          <ul className="space-y-2">
            {pins.map((pin) => (
              <li key={pin.id} className="sticker space-y-3 px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <span aria-hidden className="text-xl">
                    {pin.emoji}
                  </span>
                  <span className="min-w-0 flex-1 break-words text-sm font-bold text-ink">{pin.name}</span>
                  <ManageButtons
                    edit={t.siteMap.editPin(pin.name)}
                    remove={t.siteMap.removePin(pin.name)}
                    onEdit={() => setOpen({ ...pin, pin })}
                    onRemove={() => setRemoving(pin.id)}
                  />
                </div>
                {removing === pin.id && (
                  <ConfirmPanel
                    question={t.siteMap.confirmRemovePin(pin.name)}
                    yes={t.siteMap.confirmYes}
                    busy={busy}
                    onYes={() => run(() => data.siteMap.removePin(pin.id), t.siteMap.pinRemoved)}
                    onCancel={() => setRemoving(null)}
                  />
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {open && picture && (
        <PinForm
          pin={open.pin}
          at={{ x: open.x, y: open.y }}
          picture={picture}
          onClose={close}
          onSave={(draft) =>
            open.pin
              ? save(() => data.siteMap.updatePin(open.pin!.id, draft), t.siteMap.pinUpdated, close)
              : save(() => data.siteMap.addPin(draft), t.siteMap.pinAdded, close)
          }
        />
      )}
      {toast}
    </div>
  );
}
