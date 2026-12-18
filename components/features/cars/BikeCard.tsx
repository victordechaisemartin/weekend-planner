"use client";

import { useState } from "react";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import { BikeIcon } from "@/components/ui/icons";
import type { Bike } from "@/lib/data";
import { t } from "@/lib/i18n";
import TravelCard from "./TravelCard";

type Props = {
  bike: Bike;
  me: string | null;
  isAdmin: boolean;
  busy: boolean;
  onEdit: () => void;
  onRemove: () => void;
};

export default function BikeCard({ bike, me, isAdmin, busy, onEdit, onRemove }: Props) {
  const [asking, setAsking] = useState(false);
  const isMine = bike.rider.id === me;

  return (
    <TravelCard
      title={
        <>
          {bike.rider.name}
          {bike.model && <span className="font-semibold text-ink/60"> · {bike.model}</span>}
        </>
      }
      icon={<BikeIcon size={20} />}
      from={bike.from}
      departsAt={bike.departsAt}
      note={bike.note}
      manage={
        isMine || isAdmin
          ? {
              edit: t.travel.editBike,
              remove: t.travel.removeBike,
              onEdit,
              onRemove: () => setAsking(true),
            }
          : undefined
      }
    >
      {asking && (
        <ConfirmPanel
          question={t.travel.confirmRemoveBike}
          yes={t.travel.confirmDelete}
          busy={busy}
          onYes={onRemove}
          onCancel={() => setAsking(false)}
        />
      )}
      {isMine && <p className="text-xs font-bold text-ink/60">{t.travel.yourBike}</p>}
    </TravelCard>
  );
}
