"use client";

import { useState } from "react";
import SleepingCard from "@/components/features/sleeping/SleepingCard";
import SleepingForm from "@/components/features/sleeping/SleepingForm";
import LoadFailed from "@/components/ui/LoadFailed";
import Mascot from "@/components/ui/Mascot";
import PageHeader from "@/components/ui/PageHeader";
import PastelButton from "@/components/ui/PastelButton";
import { useChanges } from "@/components/ui/useChanges";
import { data, freeBeds, type SleepingPlace } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { SLEEPING_KINDS } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

export default function SleepingPage() {
  const { session, isAdmin } = useSession();
  const me = session?.status === "ready" ? session.guest.id : null;
  const places = useLive(data.sleeping.list, data.sleeping.subscribe);
  const { busy, run, save, toast } = useChanges(places.reload);
  const [open, setOpen] = useState<SleepingPlace | "new" | null>(null);
  const close = () => setOpen(null);

  const all = places.value ?? [];
  const myPlace = all.find((p) => p.sleepers.some((s) => s.id === me));
  const free = all.reduce((sum, place) => sum + freeBeds(place), 0);
  const kinds = weekend.sleeping.filter((kind) => kind !== "room" || isAdmin);

  return (
    <div className="min-h-screen bg-sky">
      <PageHeader title={t.sleeping.title} subtitle={t.sleeping.subtitle} />

      <div className="space-y-4 px-4 pb-10">
        {/* Hero sticker: bed status */}
        {places.value && me && (
          <div className="rounded-hero border-3 border-ink bg-violet shadow-sticker-lg p-5 flex items-center gap-4">
            <Mascot size={48} awake={!myPlace} />
            <p className="font-display text-2xl text-white leading-tight">
              {myPlace ? t.sleeping.hasBed : t.sleeping.noBed}
            </p>
          </div>
        )}

        {/* Kind counts summary */}
        {all.length > 0 && (
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-ink">
            {SLEEPING_KINDS.map((kind) => {
              const count = all.filter((p) => p.kind === kind).length;
              return (
                count > 0 && (
                  <span
                    key={kind}
                    className="rounded-full border-3 border-ink bg-white px-3 py-1 shadow-sticker text-xs font-semibold"
                  >
                    {t.sleeping.counts[kind](count)}
                  </span>
                )
              );
            })}
            <span className="rounded-full border-3 border-ink bg-sun px-3 py-1 shadow-sticker text-xs font-semibold">
              {t.sleeping.free(free)}
            </span>
          </div>
        )}

        {/* Loading skeletons */}
        {places.value === null && !places.failed && (
          <div className="space-y-4" aria-hidden>
            {[0, 1].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-sticker border-3 border-ink/20 bg-sun/20" />
            ))}
          </div>
        )}
        {places.value === null && places.failed && <LoadFailed onRetry={places.reload} />}
        {places.value?.length === 0 && (
          <p className="py-10 text-center text-sm text-ink/60">{t.sleeping.empty}</p>
        )}

        {all.map((place) => (
          <SleepingCard
            key={place.id}
            place={place}
            me={me}
            myPlace={myPlace}
            isAdmin={isAdmin}
            busy={busy}
            onJoin={() => run(() => data.sleeping.join(place.id), t.sleeping.joined)}
            onLeave={(guestId) =>
              run(
                () => data.sleeping.leave(place.id, guestId),
                guestId === me ? t.sleeping.left : t.sleeping.sleeperRemoved
              )
            }
            onEdit={() => setOpen(place)}
            onRemove={() => run(() => data.sleeping.remove(place.id), t.sleeping.removed)}
          />
        ))}

        {places.value && me && kinds.length > 0 && (
          <PastelButton variant="lavender" fullWidth onClick={() => setOpen("new")}>
            {t.sleeping.add}
          </PastelButton>
        )}
      </div>

      {open && (
        <SleepingForm
          place={open === "new" ? undefined : open}
          kinds={kinds}
          myPlace={myPlace}
          onClose={close}
          onSave={(draft, hostSleepsHere) =>
            open === "new"
              ? save(() => data.sleeping.add(draft, hostSleepsHere), t.sleeping.added, close)
              : save(() => data.sleeping.update(open.id, draft), t.sleeping.updated, close)
          }
        />
      )}
      {toast}
    </div>
  );
}
