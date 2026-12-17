"use client";

import { useState } from "react";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import PastelButton from "@/components/ui/PastelButton";
import PeopleList from "@/components/ui/PeopleList";
import { freeSeats, type Car } from "@/lib/data";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import TravelCard from "./TravelCard";

export function SeatsBadge({ free }: { free: number }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-charcoal",
        free === 0 ? "bg-pink/40" : "bg-mint/60"
      )}
    >
      {free === 0 ? `🌺 ${t.travel.full}` : `🌱 ${t.news.freeSeats(free)}`}
    </span>
  );
}

type Props = {
  car: Car;
  me: string | null;
  isAdmin: boolean;
  busy: boolean;
  onJoin: () => void;
  onLeave: (guestId: string) => void;
  onEdit: () => void;
  onRemove: () => void;
};

export default function CarCard({ car, me, isAdmin, busy, onJoin, onLeave, onEdit, onRemove }: Props) {
  // What the panel asks about: the whole car, or one passenger
  const [asking, setAsking] = useState<"car" | Car["passengers"][number] | null>(null);

  const free = freeSeats(car);
  const isDriver = car.driver.id === me;
  const isInside = car.passengers.some((p) => p.id === me);
  const canManage = isDriver || isAdmin;

  return (
    <TravelCard
      title={<>🚗 {t.travel.carOf(car.driver.name)}</>}
      badge={<SeatsBadge free={free} />}
      color="pink"
      from={car.from}
      stops={car.stops}
      departsAt={car.departsAt}
      note={car.note}
      manage={
        canManage
          ? {
              edit: t.travel.editCar,
              remove: t.travel.removeCar,
              onEdit,
              onRemove: () => setAsking("car"),
            }
          : undefined
      }
    >
      <PeopleList
        label={t.travel.passengers}
        people={car.passengers}
        left={free > 0 ? t.news.freeSeats(free) : undefined}
        remove={{
          label: t.travel.removePassenger,
          allowed: (p) => canManage && p.id !== me,
          onRemove: setAsking,
        }}
      />

      {asking === "car" && (
        <ConfirmPanel
          question={t.travel.confirmRemoveCar(car.passengers.length)}
          yes={t.travel.confirmDelete}
          busy={busy}
          onYes={onRemove}
          onCancel={() => setAsking(null)}
        />
      )}
      {asking !== null && asking !== "car" && (
        <ConfirmPanel
          question={t.travel.confirmRemovePassenger(asking.name)}
          yes={t.travel.confirmYes}
          busy={busy}
          onYes={() => {
            onLeave(asking.id);
            setAsking(null);
          }}
          onCancel={() => setAsking(null)}
        />
      )}

      {isDriver ? (
        <p className="text-xs font-semibold text-charcoal/70">{t.travel.yourCar}</p>
      ) : isInside ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-charcoal">{t.travel.inside}</p>
          <PastelButton variant="lavender" disabled={busy} onClick={() => me && onLeave(me)} className="px-5 text-xs">
            {t.travel.leave}
          </PastelButton>
        </div>
      ) : (
        free > 0 && (
          <PastelButton variant="mint" fullWidth disabled={busy || !me} onClick={onJoin}>
            {t.travel.join}
          </PastelButton>
        )
      )}
    </TravelCard>
  );
}
