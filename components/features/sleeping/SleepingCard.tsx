"use client";

import { useState } from "react";
import Mascot from "@/components/ui/Mascot";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import ManageButtons from "@/components/ui/ManageButtons";
import PastelButton from "@/components/ui/PastelButton";
import PeopleList from "@/components/ui/PeopleList";
import { freeBeds, type Sleeper, type SleepingPlace } from "@/lib/data";
import { t } from "@/lib/i18n";
import { SLEEPING_ICON } from "@/lib/sleeping";
import { cn } from "@/lib/utils";

/** Card background and text colour by kind */
const KIND_BG: Record<SleepingPlace["kind"], string> = {
  tent: "bg-violet",
  van: "bg-sun",
  room: "bg-white",
  other: "bg-sky",
};
const KIND_TEXT: Record<SleepingPlace["kind"], string> = {
  tent: "text-white",
  van: "text-ink",
  room: "text-ink",
  other: "text-ink",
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

  const KindIcon = SLEEPING_ICON[place.kind];
  const bg = KIND_BG[place.kind];
  const textColor = KIND_TEXT[place.kind];
  const subTextColor = place.kind === "tent" ? "text-white/70" : "text-ink/70";

  return (
    <article
      className={cn(
        "space-y-3 rounded-sticker border-3 border-ink shadow-sticker p-5",
        bg
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1.5">
          {/* Kind icon badge */}
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-3 border-ink bg-white">
              <KindIcon size={14} />
            </span>
            <h3 className={cn("break-words font-bold text-base", textColor)}>
              {place.name}
            </h3>
          </span>
          <p className={cn("break-words text-xs font-semibold", subTextColor)}>
            {t.sleeping.by(place.host.name)}
          </p>
          {/* Free / full badge */}
          <span
            className={cn(
              "inline-block rounded-full border-3 border-ink px-2.5 py-0.5 text-xs font-semibold",
              free === 0 ? "bg-ink text-white" : "bg-sun text-ink"
            )}
          >
            {free === 0 ? t.sleeping.full : t.sleeping.free(free)}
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
            <span className="ml-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-ink/30 px-2 py-0.5 text-xs font-semibold bg-white/60">
              <Mascot size={14} awake={false} />
              {t.sleeping.snores}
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
          <p className={cn("text-sm font-semibold", textColor)}>{t.sleeping.inside}</p>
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
