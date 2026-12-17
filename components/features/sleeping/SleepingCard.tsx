"use client";

import { useState } from "react";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import ManageButtons from "@/components/ui/ManageButtons";
import PastelButton from "@/components/ui/PastelButton";
import PeopleList from "@/components/ui/PeopleList";
import { freeBeds, type Sleeper, type SleepingPlace } from "@/lib/data";
import { t } from "@/lib/i18n";
import { SLEEPING_EMOJI } from "@/lib/sleeping";
import { cn } from "@/lib/utils";

const COLORS: Record<SleepingPlace["kind"], string> = {
  tent: "border-lavender",
  van: "border-mint",
  room: "border-pink",
  other: "border-yellow",
};

type Props = {
  place: SleepingPlace;
  me: string | null;
  /** Where this person sleeps now */
  myPlace?: SleepingPlace;
  isAdmin: boolean;
  busy: boolean;
  onJoin: () => void;
  onLeave: (guestId: string) => void;
  onEdit: () => void;
  onRemove: () => void;
};

export default function SleepingCard({
  place,
  me,
  myPlace,
  isAdmin,
  busy,
  onJoin,
  onLeave,
  onEdit,
  onRemove,
}: Props) {
  // What the panel asks about: deleting the place, moving here, or removing someone
  const [asking, setAsking] = useState<"remove" | "move" | Sleeper | null>(null);
  const answer = (action: () => void) => () => {
    setAsking(null);
    action();
  };

  const free = freeBeds(place);
  const isInside = myPlace?.id === place.id;
  const canManage = isAdmin || place.host.id === me;
  const others = place.sleepers.filter((s) => s.id !== me).length;

  return (
    <article className={cn("space-y-3 rounded-3xl border-l-4 bg-white p-5 shadow-sm", COLORS[place.kind])}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1.5">
          <h3 className="break-words font-bold text-charcoal">
            <span role="img" aria-label={t.sleeping.kinds[place.kind]}>
              {SLEEPING_EMOJI[place.kind]}
            </span>{" "}
            {place.name}
          </h3>
          <p className="break-words text-xs text-charcoal/70">{t.sleeping.by(place.host.name)}</p>
          <span
            className={cn(
              "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-charcoal",
              free === 0 ? "bg-pink/40" : "bg-mint/60"
            )}
          >
            {free === 0 ? `🌺 ${t.sleeping.full}` : `🌼 ${t.sleeping.free(free)}`}
          </span>
        </div>
        {/* A host who is no longer an admin cannot change a room. */}
        {canManage && (isAdmin || place.kind !== "room") && (
          <ManageButtons
            edit={t.sleeping.edit}
            remove={t.sleeping.remove}
            onEdit={onEdit}
            onRemove={() => setAsking("remove")}
          />
        )}
      </div>

      <PeopleList
        label={t.sleeping.sleepers}
        people={place.sleepers}
        detail={(s) =>
          s.snores && (
            <span className="ml-1 whitespace-nowrap rounded-full bg-lavender/50 px-2 py-0.5 text-xs font-semibold">
              😴 {t.sleeping.snores}
            </span>
          )
        }
        left={free > 0 ? t.sleeping.free(free) : undefined}
        remove={{
          label: t.sleeping.removeSleeper,
          allowed: (s) => canManage && s.id !== me,
          onRemove: setAsking,
        }}
      />

      {asking === "remove" && (
        <ConfirmPanel
          question={t.sleeping.confirmRemove(others)}
          yes={t.sleeping.confirmDelete}
          busy={busy}
          onYes={answer(onRemove)}
          onCancel={() => setAsking(null)}
        />
      )}
      {asking === "move" && myPlace && (
        <ConfirmPanel
          question={t.sleeping.confirmMove(myPlace.name)}
          yes={t.sleeping.confirmMoveYes}
          busy={busy}
          onYes={answer(onJoin)}
          onCancel={() => setAsking(null)}
        />
      )}
      {asking !== null && typeof asking === "object" && (
        <ConfirmPanel
          question={t.sleeping.confirmRemoveSleeper(asking.name)}
          yes={t.sleeping.confirmRemoveYes}
          busy={busy}
          onYes={answer(() => onLeave(asking.id))}
          onCancel={() => setAsking(null)}
        />
      )}

      {isInside && me ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-charcoal">{t.sleeping.inside}</p>
          <PastelButton variant="lavender" disabled={busy} onClick={() => onLeave(me)} className="px-5 text-xs">
            {t.sleeping.leave}
          </PastelButton>
        </div>
      ) : (
        free > 0 &&
        asking !== "move" && (
          <PastelButton
            variant="mint"
            fullWidth
            disabled={busy || !me}
            onClick={() => (myPlace ? setAsking("move") : onJoin())}
          >
            {t.sleeping.join}
          </PastelButton>
        )
      )}
    </article>
  );
}
