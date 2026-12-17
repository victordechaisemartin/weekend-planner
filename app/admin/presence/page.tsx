"use client";

import type { ReactNode } from "react";
import LoadFailed from "@/components/ui/LoadFailed";
import { summarise } from "@/lib/attendance";
import { downloadCsv } from "@/lib/csv";
import { data, type Attendee } from "@/lib/data";
import { useLive } from "@/lib/data/hooks";
import { moments, t } from "@/lib/i18n";
import { slug } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

const KEYS = moments.map((m) => m.key);

export default function AdminPresencePage() {
  const attendance = useLive(data.attendance.list, data.attendance.subscribe);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-lilita)] text-2xl uppercase text-charcoal">
          🗓️ {t.presence.title}
        </h1>
        <p className="mt-0.5 text-sm text-charcoal/70">{t.presence.subtitle}</p>
      </div>
      {attendance.value ? (
        <Presence attendees={attendance.value} />
      ) : attendance.failed ? (
        <LoadFailed onRetry={attendance.reload} />
      ) : (
        <div className="space-y-3" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-pink/15" />
          ))}
        </div>
      )}
    </div>
  );
}

function Presence({ attendees }: { attendees: Attendee[] }) {
  const { moments: summary, unanswered } = summarise(attendees, KEYS);
  const rows = moments.map((moment, i) => ({ ...moment, ...summary[i] }));
  const withDiets = rows.filter((row) => row.diets.length > 0);

  function exportCsv() {
    downloadCsv(
      `${slug(weekend.name)}-${t.presence.csvFile}.csv`,
      [
        [t.presence.csvName, ...rows.map((row) => row.short)],
        ...attendees.map((a) => [a.name, ...KEYS.map((key) => (a.moments.includes(key) ? "✓" : ""))]),
      ],
      weekend.language
    );
  }

  return (
    <>
      <ul className="relative flex gap-2 overflow-x-auto pb-1">
        {rows.map((row) => (
          <Count key={row.key} emoji={row.emoji} label={row.short} value={row.people.length} />
        ))}
        <Count emoji="❓" label={t.presence.noAnswer} value={unanswered.length} quiet />
      </ul>

      <div className="space-y-3">
        {rows.map((row) => (
          <Section key={row.key} title={`${row.emoji} ${row.label}`} count={row.people.length}>
            <Names people={row.people} empty={t.presence.nobody} />
          </Section>
        ))}
      </div>

      <details open className="group">
        <summary className="mb-3 flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
          <h2 className="text-xs font-extrabold uppercase tracking-widest text-charcoal/70">
            ⚠️ {t.presence.diets}
          </h2>
          <Arrow />
        </summary>
        <div className="space-y-3">
          {withDiets.map((row) => (
            <div key={row.key} className="space-y-2 rounded-2xl bg-lavender/15 p-4">
              <p className="text-xs font-extrabold uppercase tracking-widest text-charcoal/70">
                {row.emoji} {row.label}
              </p>
              {row.diets.map((diet) => (
                <p key={diet.key} className="text-sm text-charcoal">
                  {diet.emoji}{" "}
                  <span className="font-semibold">
                    {t.presence.dietCount[diet.key](diet.names.length)}
                  </span>{" "}
                  <span className="text-charcoal/70">({diet.names.join(", ")})</span>
                </p>
              ))}
            </div>
          ))}
          {withDiets.length === 0 && (
            <p className="text-sm text-charcoal/60">{t.presence.noDiets}</p>
          )}
        </div>
      </details>

      <Section title={`❓ ${t.presence.unanswered}`} count={unanswered.length}>
        <Names people={unanswered} empty={`${t.presence.allAnswered} ${weekend.emoji}`} />
      </Section>

      {attendees.length > 0 && (
        <button
          type="button"
          onClick={exportCsv}
          className="w-full rounded-full bg-mint py-3 text-sm font-bold text-charcoal shadow-md transition-all active:scale-95"
        >
          {t.presence.export}
        </button>
      )}
    </>
  );
}

function Count({
  emoji,
  label,
  value,
  quiet = false,
}: {
  emoji: string;
  label: string;
  value: number;
  quiet?: boolean;
}) {
  return (
    <li
      className={`flex min-w-[76px] shrink-0 flex-col items-center rounded-2xl px-3 py-2 ${
        quiet ? "bg-charcoal/5" : "bg-pink/20"
      }`}
    >
      <span className="text-lg leading-none" aria-hidden>
        {emoji}
      </span>
      <span className="text-2xl font-black leading-tight tabular-nums text-charcoal">{value}</span>
      <span className="mt-0.5 text-center text-[10px] font-extrabold uppercase leading-tight tracking-wide text-charcoal/70">
        {label}
      </span>
    </li>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <details open className="group rounded-2xl bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="text-sm font-bold text-charcoal">
          {title} <span className="font-normal text-charcoal/70">· {t.presence.people(count)}</span>
        </span>
        <Arrow />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

function Arrow() {
  return (
    <span aria-hidden className="ml-2 shrink-0 text-xs text-charcoal/60 transition-transform group-open:rotate-180">
      ▼
    </span>
  );
}

function Names({ people, empty }: { people: Attendee[]; empty: string }) {
  if (people.length === 0) return <p className="text-sm text-charcoal/60">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {people.map((p) => (
        <li key={p.id} className="rounded-full bg-pink/20 px-3 py-1 text-sm font-medium text-charcoal">
          {p.name}
        </li>
      ))}
    </ul>
  );
}
