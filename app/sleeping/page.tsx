"use client";

import { useState } from "react";
import SleepingCard from "@/components/features/sleeping/SleepingCard";
import SleepingForm from "@/components/features/sleeping/SleepingForm";
import LoadFailed from "@/components/ui/LoadFailed";
import PageHeader from "@/components/ui/PageHeader";
import PastelButton from "@/components/ui/PastelButton";
import { useChanges } from "@/components/ui/useChanges";
import { data, freeBeds, type SleepingPlace } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { SLEEPING_EMOJI } from "@/lib/sleeping";
import { SLEEPING_KINDS } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

const pill = "rounded-full px-3 py-1.5";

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
    <div className="min-h-screen bg-cream">
      <PageHeader title={t.sleeping.title} subtitle={t.sleeping.subtitle} />

      <div className="space-y-4 px-4 pb-10">
        {all.length > 0 && (
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-charcoal">
            {SLEEPING_KINDS.map((kind) => {
              const count = all.filter((p) => p.kind === kind).length;
              return (
                count > 0 && (
                  <span key={kind} className={`${pill} bg-lavender/40`}>
                    {SLEEPING_EMOJI[kind]} {t.sleeping.counts[kind](count)}
                  </span>
                )
              );
            })}
            <span className={`${pill} bg-mint/60`}>🌼 {t.sleeping.free(free)}</span>
          </div>
        )}

        {places.value && me && (
          <p className="break-words text-sm font-semibold text-charcoal">
            {myPlace ? t.sleeping.yours(myPlace.name) : t.sleeping.noBed}
          </p>
        )}

        {places.value === null && !places.failed && (
          <div className="space-y-4" aria-hidden>
            {[0, 1].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-3xl bg-lavender/30" />
            ))}
          </div>
        )}
        {places.value === null && places.failed && <LoadFailed onRetry={places.reload} />}
        {places.value?.length === 0 && (
          <p className="py-10 text-center text-sm text-charcoal/70">{t.sleeping.empty}</p>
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
