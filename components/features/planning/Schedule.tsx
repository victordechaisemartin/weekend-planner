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
            <h2 aria-hidden className="mb-2 flex items-center gap-2 text-charcoal">
              <span className="text-4xl font-black leading-none">{day.number}</span>
              <span className="rounded-full bg-pink px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider">
                {day.badge}
              </span>
            </h2>
            <ul className="space-y-2 rounded-3xl bg-pink p-3">
              {today.length === 0 && (
                <li className="px-2 py-1 text-sm text-charcoal">{t.planning.freeDay}</li>
              )}
              {today.map((a) => (
                <li key={a.id} className="flex items-baseline gap-3 rounded-2xl bg-white px-4 py-3 text-charcoal">
                  {a.time && (
                    <span className="w-20 shrink-0 break-words text-sm font-black text-berry">{a.time}</span>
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
