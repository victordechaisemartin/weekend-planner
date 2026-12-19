"use client";

import { locale, t } from "@/lib/i18n";
import { useEventStart } from "@/lib/useEventStart";
import { formatDate } from "@/lib/weekend";
import { weekend } from "@/weekend.config";
import Display from "@/components/ui/Display";
import Kicker from "@/components/ui/Kicker";

/** The top of the festival poster */
export default function PosterHeader() {
  const startsAt = useEventStart();
  return (
    <header className="mb-6 px-5 pt-8 pb-2 text-center">
      <Display as="h1" size="lg" className="mb-1 text-[2.75rem]">
        {t.planning.title}
      </Display>
      <Kicker className="mt-4">
        {formatDate({ ...weekend, startsAt }, locale)} · {weekend.place.name}
      </Kicker>
    </header>
  );
}
