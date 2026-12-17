"use client";

import { useEffect, useState } from "react";
import { locale, t } from "@/lib/i18n";
import { useEventStart } from "@/lib/useEventStart";
import { formatDate, formatTime } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

type Slot = { value: number; label: string };

function slotsFor(ms: number): Slot[] {
  const left = Math.max(0, ms);
  return [
    { value: Math.floor(left / 86_400_000), label: t.news.days },
    { value: Math.floor((left % 86_400_000) / 3_600_000), label: t.news.hours },
    { value: Math.floor((left % 3_600_000) / 60_000), label: t.news.minutes },
    { value: Math.floor((left % 60_000) / 1_000), label: t.news.seconds },
  ];
}

export default function CountdownBanner() {
  const startsAt = useEventStart();
  // Starts at zero so that the server and the browser draw the same thing.
  const [slots, setSlots] = useState<Slot[]>(() => slotsFor(0));

  useEffect(() => {
    const tick = () => setSlots(slotsFor(Date.parse(startsAt) - Date.now()));
    tick();
    const id = setInterval(tick, 1_000);
    return () => clearInterval(id);
  }, [startsAt]);

  const event = { ...weekend, startsAt };
  return (
    <div className="relative rounded-3xl border-2 border-dashed border-pink/50 bg-white/70 px-5 py-5 text-center">
      {["top-2 left-3", "top-2 right-3", "bottom-2 left-3", "bottom-2 right-3"].map((pos) => (
        <span key={pos} className={`absolute ${pos} text-sm select-none`} aria-hidden>
          {weekend.emoji}
        </span>
      ))}

      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal/60 mb-3">
        {t.news.countdown}
      </p>

      <div className="flex justify-center gap-3">
        {slots.map(({ value, label }) => (
          <div key={label} className="flex flex-col items-center gap-1">
            <div className="w-16 rounded-2xl bg-pink/15 py-2.5">
              <span className="block text-2xl font-extrabold text-charcoal tabular-nums leading-none">
                {String(value).padStart(2, "0")}
              </span>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-charcoal/60">
              {label}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11px] text-charcoal/60 font-medium">
        {formatDate(event, locale)} · {formatTime(event, locale)} 🎵
      </p>
    </div>
  );
}
