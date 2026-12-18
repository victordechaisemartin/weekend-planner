import type { ReactNode } from "react";
import ManageButtons, { type Manage } from "@/components/ui/ManageButtons";
import { ClockIcon, PinIcon } from "@/components/ui/icons";
import type { Place } from "@/lib/data";
import { departure, t } from "@/lib/i18n";

// The parts that the car and bike cards have in common.

export default function TravelCard({
  title,
  badge,
  icon,
  from,
  stops = [],
  departsAt,
  note,
  children,
  manage,
}: {
  title: ReactNode;
  badge?: ReactNode;
  /** Vehicle icon shown in a sun-colored badge */
  icon: ReactNode;
  from: Place | null;
  stops?: Place[];
  departsAt: string | null;
  note: string;
  children?: ReactNode;
  /** For the owner and admins */
  manage?: Manage;
}) {
  const lost = [from, ...stops].filter((p): p is Place => p !== null && p.lat === null);
  return (
    <article className="sticker space-y-3 p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-sun p-1">
            {icon}
          </span>
          <div className="min-w-0 space-y-1.5">
            <h3 className="break-words font-extrabold text-ink">{title}</h3>
            {badge}
          </div>
        </div>
        {manage && <ManageButtons {...manage} />}
      </div>

      <div className="space-y-1.5 text-sm text-ink/80">
        {from && (
          <Line icon={<PinIcon size={16} />}>{from.address}</Line>
        )}
        {departsAt && (
          <Line icon={<ClockIcon size={16} />}>
            <span className="font-extrabold">{departure(departsAt)}</span>
          </Line>
        )}
        {stops.length > 0 && (
          <Line icon={<PinIcon size={16} />}>
            <span className="sr-only">{t.travel.stops} : </span>
            {stops.map((s) => s.address).join(" → ")}
          </Line>
        )}
      </div>

      {note && (
        <p className="break-words rounded-sticker border-2 border-ink/20 bg-sun/20 px-3 py-2 text-sm text-ink/80">
          {note}
        </p>
      )}
      {manage && lost.length > 0 && (
        <p className="break-words text-xs font-semibold text-tomato">
          {t.travel.notOnMap(lost.map((p) => p.address).join(", "))}
        </p>
      )}
      {children}
    </article>
  );
}

function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span aria-hidden className="mt-0.5 shrink-0">{icon}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}
