"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import CountChip from "@/components/features/admin/CountChip";
import LoadFailed from "@/components/ui/LoadFailed";
import { downloadCsv } from "@/lib/csv";
import { DIETS } from "@/lib/diets";
import type { GuestRow } from "@/lib/guests";
import { moments, t } from "@/lib/i18n";
import { isOn } from "@/lib/routes";
import { SLEEPING_EMOJI } from "@/lib/sleeping";
import { useGuests } from "@/lib/useGuests";
import { cn } from "@/lib/utils";
import { slug } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

type Filter = "all" | "noTravel" | "noBed";

const DRINKS = [
  { key: "beer", emoji: "🍺" },
  { key: "wine", emoji: "🍷" },
  { key: "spirits", emoji: "🥃" },
] as const;

const FILTERS: Filter[] = [
  "all",
  ...(isOn("/cars") ? (["noTravel"] as const) : []),
  ...(isOn("/sleeping") ? (["noBed"] as const) : []),
];

const isIn: Record<Filter, (guest: GuestRow) => boolean> = {
  all: () => true,
  noTravel: (guest) => !guest.travel,
  noBed: (guest) => !guest.bed,
};

/** "Voiture de Chloé", "Conduit sa voiture", "À vélo · Vélo pliant", or nothing */
function travelText({ id, travel }: GuestRow): string {
  if (!travel) return "";
  if ("bike" in travel) return [t.guestList.bike, travel.bike.model].filter(Boolean).join(" · ");
  return travel.car.driver.id === id ? t.guestList.drives : t.travel.carOf(travel.car.driver.name);
}

function exportCsv(guests: GuestRow[]) {
  const { csv, csvFile, diets, drinks } = t.guestList;
  const tick = (yes: boolean) => (yes ? "✓" : "");
  downloadCsv(
    `${slug(weekend.name)}-${csvFile}.csv`,
    [
      [
        csv.name,
        ...DIETS.map((diet) => diets[diet.key]),
        ...DRINKS.map((drink) => drinks[drink.key]),
        csv.snores,
        ...(isOn("/cars") ? [csv.travel] : []),
        ...(isOn("/sleeping") ? [csv.bed] : []),
      ],
      ...guests.map((guest) => [
        guest.name,
        ...DIETS.map((diet) => tick(guest.diets.includes(diet.key))),
        ...DRINKS.map((drink) => t.profile.levels[guest[drink.key]]),
        tick(guest.snores),
        ...(isOn("/cars") ? [travelText(guest) || csv.none] : []),
        ...(isOn("/sleeping") ? [guest.bed?.name ?? csv.none] : []),
      ]),
    ],
    weekend.language
  );
}

export default function AdminGuestsPage() {
  const guests = useGuests();
  const [filter, setFilter] = useState<Filter>("all");

  if (!guests.value) {
    return guests.failed ? (
      <LoadFailed onRetry={guests.reload} />
    ) : (
      <div className="space-y-3" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-sticker bg-ink/10" />
        ))}
      </div>
    );
  }

  const { rows } = guests.value;
  const count = (test: (guest: GuestRow) => boolean) => rows.filter(test).length;
  const chips = [
    ...DIETS.map(({ key, emoji }) => ({
      emoji,
      label: t.guestList.diets[key],
      value: count((g) => g.diets.includes(key)),
    })),
    ...DRINKS.map(({ key, emoji }) => ({
      emoji,
      label: t.guestList.aLotOf(t.guestList.drinks[key]),
      value: count((g) => g[key] === 3),
    })),
    { emoji: "😴", label: t.guestList.snorers, value: count((g) => g.snores) },
    ...moments.map(({ key, emoji, short }) => ({
      emoji,
      label: short,
      value: count((g) => g.moments.includes(key)),
    })),
  ].filter((chip) => chip.value > 0);
  const shown = rows.filter(isIn[filter]);

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl text-ink">
        {weekend.emoji} {t.admin.guests}
      </h1>

      <ul className="relative flex gap-2 overflow-x-auto pb-1">
        <CountChip emoji={weekend.emoji} label={t.guestList.total} value={rows.length} />
        {chips.map((chip) => (
          <CountChip key={chip.label} {...chip} />
        ))}
      </ul>

      {FILTERS.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "press rounded-full border-3 border-ink px-4 py-2 text-sm font-extrabold shadow-sticker",
                filter === f ? "bg-sun text-ink" : "bg-white text-ink"
              )}
            >
              {t.guestList[f]} · {count(isIn[f])}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink/60">{t.guestList.nobody}</p>
      ) : (
        <ul className="sticker divide-y-2 divide-ink/10 overflow-hidden">
          {shown.map((guest) => (
            <GuestCard key={guest.id} guest={guest} />
          ))}
        </ul>
      )}

      {rows.length > 0 && (
        <Button variant="white" fullWidth onClick={() => exportCsv(rows)}>
          {t.guestList.export}
        </Button>
      )}
    </div>
  );
}

const badge = "rounded-full border border-ink/15 px-2 py-0.5 text-xs font-semibold text-ink";

function GuestCard({ guest }: { guest: GuestRow }) {
  const diets = DIETS.filter((diet) => guest.diets.includes(diet.key));
  const drinks = DRINKS.filter((drink) => guest[drink.key] > 0);
  const emoji = guest.travel && "bike" in guest.travel ? "🚲" : "🚗";

  return (
    <li className="space-y-1.5 px-4 py-3">
      <h2 className="break-words font-extrabold text-ink">{guest.name}</h2>
      {(diets.length > 0 || drinks.length > 0 || guest.snores) && (
        <p className="flex flex-wrap gap-1">
          {diets.map((diet) => (
            <span key={diet.key} className={`${badge} bg-sky`}>
              {diet.emoji} {t.guestList.diets[diet.key]}
            </span>
          ))}
          {drinks.map((drink) => (
            <span key={drink.key} className={`${badge} bg-sun`}>
              {drink.emoji} <span className="sr-only">{t.guestList.drinks[drink.key]} : </span>
              {t.profile.levels[guest[drink.key]]}
            </span>
          ))}
          {guest.snores && <span className={`${badge} bg-ink/10`}>😴 {t.guestList.snores}</span>}
        </p>
      )}
      <p className="flex flex-wrap gap-1.5 text-xs text-ink">
        {isOn("/cars") && (
          <Where emoji={emoji} text={travelText(guest)} missing={t.guestList.noTravel} />
        )}
        {isOn("/sleeping") && (
          <Where
            emoji={guest.bed ? SLEEPING_EMOJI[guest.bed.kind] : "⛺"}
            text={guest.bed?.name}
            missing={t.guestList.noBed}
          />
        )}
      </p>
    </li>
  );
}

/** What is missing stands out, because the list is there to find it. */
function Where({ emoji, text, missing }: { emoji: string; text?: string; missing: string }) {
  return (
    <span className={cn("break-words rounded-full py-0.5", text ? "pr-2" : "bg-tomato/15 border border-tomato/30 px-2 font-semibold text-tomato")}>
      <span aria-hidden>{emoji}</span> {text || missing}
    </span>
  );
}
