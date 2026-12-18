"use client";

import { useState } from "react";
import ArtistForm from "@/components/features/lineup/ArtistForm";
import Button from "@/components/ui/Button";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import LoadFailed from "@/components/ui/LoadFailed";
import ManageButtons from "@/components/ui/ManageButtons";
import { useChanges } from "@/components/ui/useChanges";
import { data, type Artist } from "@/lib/data";
import { useLive } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { weekend } from "@/weekend.config";

const arrow = "h-9 w-9 rounded-full border-2 border-ink bg-white text-sm font-bold text-ink disabled:opacity-30";

export default function AdminLineupPage() {
  const lineup = useLive(data.lineup.list, data.lineup.subscribe);
  const { busy, run, save, toast } = useChanges(lineup.reload);
  const [open, setOpen] = useState<Artist | "new" | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const close = () => setOpen(null);

  if (!lineup.value) {
    return lineup.failed ? (
      <LoadFailed onRetry={lineup.reload} />
    ) : (
      <div aria-hidden className="h-48 animate-pulse rounded-3xl bg-ink/10" />
    );
  }

  const artists = lineup.value;
  return (
    <div className="space-y-4">
      <Button variant="sun" fullWidth onClick={() => setOpen("new")}>
        {t.lineup.add}
      </Button>

      {artists.length === 0 && (
        <div className="space-y-1 py-14 text-center">
          <p className="font-bold text-ink">{t.lineup.empty}</p>
          <p className="text-sm text-ink/70">{t.lineup.emptyHint}</p>
        </div>
      )}

      <ul className="space-y-3">
        {artists.map((artist, i) => (
          <li key={artist.id} className="space-y-3 rounded-sticker border-3 border-ink shadow-sticker bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-sticker border-2 border-ink bg-sun text-xl">
                {artist.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={artist.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span aria-hidden>{weekend.lineup?.emoji ?? weekend.emoji}</span>
                )}
              </div>
              <div className="min-w-0 flex-1 break-words text-ink">
                <h2 className="text-sm font-bold leading-tight">{artist.name}</h2>
                {artist.alias && <p className="text-xs italic text-ink/70">{artist.alias}</p>}
                {artist.style && <p className="text-xs text-ink/70">{artist.style}</p>}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={artist.revealed}
                aria-label={t.lineup.reveal(artist.name)}
                disabled={busy}
                onClick={() =>
                  run(
                    () => data.lineup.setRevealed(artist.id, !artist.revealed),
                    artist.revealed ? t.lineup.nowHidden : t.lineup.nowRevealed
                  )
                }
                className={cn(
                  "shrink-0 rounded-full border-2 border-ink px-3 py-2 text-xs font-bold text-ink",
                  artist.revealed ? "bg-sun" : "bg-white"
                )}
              >
                {artist.revealed ? t.lineup.revealed : t.lineup.hidden}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  aria-label={t.lineup.up(artist.name)}
                  disabled={busy || i === 0}
                  onClick={() => run(() => data.lineup.move(artist.id, -1), t.lineup.updated)}
                  className={arrow}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={t.lineup.down(artist.name)}
                  disabled={busy || i === artists.length - 1}
                  onClick={() => run(() => data.lineup.move(artist.id, 1), t.lineup.updated)}
                  className={arrow}
                >
                  ↓
                </button>
              </div>
              <ManageButtons
                edit={t.lineup.edit(artist.name)}
                remove={t.lineup.remove(artist.name)}
                onEdit={() => setOpen(artist)}
                onRemove={() => setRemoving(artist.id)}
              />
            </div>

            {removing === artist.id && (
              <ConfirmPanel
                question={t.lineup.confirmRemove(artist.name)}
                yes={t.lineup.confirmYes}
                busy={busy}
                onYes={() => run(() => data.lineup.remove(artist.id), t.lineup.removed)}
                onCancel={() => setRemoving(null)}
              />
            )}
          </li>
        ))}
      </ul>

      {open && (
        <ArtistForm
          artist={open === "new" ? undefined : open}
          onClose={close}
          onSave={(draft) =>
            open === "new"
              ? save(() => data.lineup.add(draft), t.lineup.added, close)
              : save(() => data.lineup.update(open.id, draft), t.lineup.updated, close)
          }
        />
      )}
      {toast}
    </div>
  );
}
