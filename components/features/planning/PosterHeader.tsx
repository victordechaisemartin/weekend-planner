"use client";

import EventTitle from "@/components/ui/EventTitle";
import { locale, t } from "@/lib/i18n";
import { useEventStart } from "@/lib/useEventStart";
import { formatDate } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

/** The top of the festival poster */
export default function PosterHeader() {
  const startsAt = useEventStart();
  return (
    <header className="mx-4 mt-4 rounded-hero border-3 border-ink shadow-sticker-lg bg-tomato py-8 text-center">
      <div className="space-y-1 px-4">
        <EventTitle withEmoji={false} className="text-3xl text-white" />
        <p className="text-[10px] font-extrabold uppercase tracking-[0.35em] text-white/70">
          {t.planning.presents}
        </p>
        <h1 className="font-display text-2xl text-white">
          {t.planning.title} {weekend.emoji}
        </h1>
        <p className="pt-1 text-xs font-semibold uppercase tracking-[0.15em] text-white/80">
          {formatDate({ ...weekend, startsAt }, locale)} · {weekend.place.name}
        </p>
      </div>
    </header>
  );
}
