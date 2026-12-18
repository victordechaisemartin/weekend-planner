"use client";

import type { Activity } from "@/lib/data";
import { dayName, t } from "@/lib/i18n";
import { daysToShow } from "@/lib/schedule";
import { useDays } from "@/lib/useDays";
import { weekend } from "@/weekend.config";

/** The programme, day by day */
export default function Schedule({ activities }: { activities: Activity[] }) {
  const days = useDays(daysToShow(activities, weekend.days));
  return (
    <div className="space-y-5">
      {days.map((day, i) => {
        const today = activities.filter((a) => a.day === i);
        return (
          <section key={day.date} aria-label={dayName(day.date)}>
            <h2 aria-hidden className="mb-2 flex items-center gap-2">
              <span className="font-display text-4xl text-ink leading-none">{day.number}</span>
              <span className="rounded-full bg-sun px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-ink">
                {day.badge}
              </span>
            </h2>
            <ul className="space-y-2">
              {today.length === 0 && (
                <li className="px-2 py-1 text-sm text-ink">{t.planning.freeDay}</li>
              )}
              {today.map((a) => (
                <li key={a.id} className="flex items-baseline gap-3 rounded-sticker border-3 border-ink shadow-sticker bg-white px-4 py-3 text-ink">
                  {a.time && (
                    <span className="w-20 shrink-0 break-words rounded-full bg-violet/20 px-2 text-xs font-bold text-ink">{a.time}</span>
                  )}
                  <span className="min-w-0 break-words text-sm">{a.name}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
