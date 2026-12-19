"use client";

import { useEffect, useState } from "react";
import { locale, t } from "@/lib/i18n";
import { useEventStart } from "@/lib/useEventStart";
import { formatDate, formatTime } from "@/lib/weekend";
import { weekend } from "@/weekend.config";
import Starburst from "@/components/ui/Starburst";
import Kicker from "@/components/ui/Kicker";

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

function DigitSlot({ value, label }: Slot) {
  return (
    <div className="flex flex-col items-center gap-1">
      <Starburst size={72} fill="#F6C445" outline>
        <span
          className="font-black text-ink tabular-nums text-2xl leading-none"
          style={{ fontVariationSettings: '"wdth" 125, "wght" 900' }}
        >
          {String(value).padStart(2, "0")}
        </span>
      </Starburst>
      <Kicker>{label}</Kicker>
    </div>
  );
}

export default function CountdownBanner() {
  const startsAt = useEventStart();
  const [slots, setSlots] = useState<Slot[]>(() => slotsFor(0));

  useEffect(() => {
    const tick = () => setSlots(slotsFor(Date.parse(startsAt) - Date.now()));
    tick();
    const id = setInterval(tick, 1_000);
    return () => clearInterval(id);
  }, [startsAt]);

  const event = { ...weekend, startsAt };
  return (
    <div className="text-center space-y-3">
      <Kicker className="block text-center">{t.news.countdown}</Kicker>
      <div className="flex justify-center gap-4">
        {slots.map((slot) => (
          <DigitSlot key={slot.label} {...slot} />
        ))}
      </div>
      <p className="text-xs text-ink/70 font-medium">
        {formatDate(event, locale)} · {formatTime(event, locale)}
      </p>
    </div>
  );
}
