import type { ReactNode } from "react";
import type { Place } from "@/lib/data";
import { departure, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// The parts that the car and bike cards have in common.

const iconButton =
  "h-9 w-9 rounded-full bg-charcoal/10 text-sm transition-colors hover:bg-charcoal/15";

export default function TravelCard({
  title,
  badge,
  color,
  from,
  stops = [],
  departsAt,
  note,
  children,
  manage,
}: {
  title: ReactNode;
  badge?: ReactNode;
  color: "pink" | "lavender";
  from: Place | null;
  stops?: Place[];
  departsAt: string | null;
  note: string;
  children?: ReactNode;
  /** For the owner and admins */
  manage?: { edit: string; remove: string; onEdit: () => void; onRemove: () => void };
}) {
  const lost = [from, ...stops].filter((p): p is Place => p !== null && p.lat === null);
  return (
    <article
      className={cn(
        "space-y-3 rounded-3xl border-l-4 bg-white p-5 shadow-sm",
        { pink: "border-pink", lavender: "border-lavender" }[color]
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1.5">
          <h3 className="break-words font-bold text-charcoal">{title}</h3>
          {badge}
        </div>
        {manage && (
          <div className="flex shrink-0 gap-1.5">
            <button type="button" aria-label={manage.edit} onClick={manage.onEdit} className={iconButton}>
              ✏️
            </button>
            <button type="button" aria-label={manage.remove} onClick={manage.onRemove} className={iconButton}>
              🗑️
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1.5 text-sm text-charcoal/80">
        {from && <Line emoji="📍">{from.address}</Line>}
        {departsAt && <Line emoji="🕐">{departure(departsAt)}</Line>}
        {stops.length > 0 && (
          <Line emoji="🛑">
            <span className="sr-only">{t.travel.stops} : </span>
            {stops.map((s) => s.address).join(" → ")}
          </Line>
        )}
      </div>

      {note && (
        <p className="break-words rounded-xl bg-lavender/25 px-3 py-2 text-sm text-charcoal/80">
          💬 {note}
        </p>
      )}
      {manage && lost.length > 0 && (
        <p className="break-words text-xs font-semibold text-berry">
          {t.travel.notOnMap(lost.map((p) => p.address).join(", "))}
        </p>
      )}
      {children}
    </article>
  );
}

function Line({ emoji, children }: { emoji: string; children: ReactNode }) {
  return (
    <div className="flex gap-2">
      <span aria-hidden>{emoji}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}
