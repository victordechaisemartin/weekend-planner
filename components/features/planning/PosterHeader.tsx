"use client";

import EventTitle from "@/components/ui/EventTitle";
import { locale, t } from "@/lib/i18n";
import { useEventStart } from "@/lib/useEventStart";
import { formatDate } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

const GARLAND = ["🌸", "🌼", "🌺", "🌼", "🌸", "🌼", "🌺", "🌼", "🌸"].join(" ");
const PETALS = [
  ["🌸", "top-3 left-5 text-3xl opacity-20 -rotate-12"],
  ["🌺", "top-6 right-6 text-2xl opacity-15 rotate-12"],
  ["🌼", "bottom-4 left-10 text-xl opacity-15 rotate-6"],
  ["🌸", "bottom-3 right-8 text-2xl opacity-20 -rotate-6"],
];

/** The top of the festival poster */
export default function PosterHeader() {
  const startsAt = useEventStart();
  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-pink/25 via-lavender/15 to-cream pb-7 pt-10 text-center">
      {PETALS.map(([flower, place]) => (
        <span key={place} aria-hidden className={`absolute select-none ${place}`}>
          {flower}
        </span>
      ))}
      <p aria-hidden className="mb-3 select-none text-lg tracking-[0.2em]">
        {GARLAND}
      </p>
      <div className="relative space-y-1 px-4">
        <EventTitle withEmoji={false} className="text-3xl" />
        <p className="text-[10px] font-extrabold uppercase tracking-[0.35em] text-charcoal/65">
          {t.planning.presents}
        </p>
        <h1 className="text-2xl font-bold tracking-wide text-charcoal">
          {t.planning.title} {weekend.emoji}
        </h1>
        <p className="pt-1 text-xs font-semibold uppercase tracking-[0.15em] text-charcoal/65">
          {formatDate({ ...weekend, startsAt }, locale)} · {weekend.place.name}
        </p>
      </div>
      <p aria-hidden className="mt-4 select-none text-lg tracking-[0.2em]">
        {GARLAND}
      </p>
    </header>
  );
}
