"use client";

import type { ReactNode } from "react";
import Button from "@/components/ui/Button";
import CountChip from "@/components/features/admin/CountChip";
import LoadFailed from "@/components/ui/LoadFailed";
import { ChevronIcon } from "@/components/ui/icons";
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
        <h1 className="font-display text-2xl text-ink">
          {t.presence.title}
        </h1>
        <p className="mt-0.5 text-sm text-ink/60">{t.presence.subtitle}</p>
      </div>
      {attendance.value ? (
        <Presence attendees={attendance.value} />
      ) : attendance.failed ? (
        <LoadFailed onRetry={attendance.reload} />
      ) : (
        <div className="space-y-3" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-sticker bg-ink/10" />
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
          <CountChip key={row.key} emoji={row.emoji} label={row.short} value={row.people.length} />
        ))}
        <CountChip emoji="❓" label={t.presence.noAnswer} value={unanswered.length} quiet />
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
          <h2 className="text-xs font-extrabold uppercase tracking-widest text-ink/60">
            {t.presence.diets}
          </h2>
          <Arrow />
        </summary>
        <div className="space-y-3">
          {withDiets.map((row) => (
            <div key={row.key} className="space-y-2 rounded-sticker border-3 border-ink bg-blush p-4 shadow-sticker">
              <p className="text-xs font-extrabold uppercase tracking-widest text-ink/70">
                {row.emoji} {row.label}
              </p>
              {row.diets.map((diet) => (
                <p key={diet.key} className="text-sm text-ink">
                  {diet.emoji}{" "}
                  <span className="font-semibold">
                    {t.presence.dietCount[diet.key](diet.names.length)}
                  </span>{" "}
                  <span className="text-ink/60">({diet.names.join(", ")})</span>
                </p>
              ))}
            </div>
          ))}
          {withDiets.length === 0 && (
            <p className="text-sm text-ink/50">{t.presence.noDiets}</p>
          )}
        </div>
      </details>

      <Section title={`❓ ${t.presence.unanswered}`} count={unanswered.length}>
        <Names people={unanswered} empty={`${t.presence.allAnswered} ${weekend.emoji}`} />
      </Section>

      {attendees.length > 0 && (
        <Button variant="white" fullWidth onClick={exportCsv}>
          {t.presence.export}
        </Button>
      )}
    </>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <details open className="group sticker overflow-hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="text-sm font-extrabold text-ink">
          {title} <span className="font-semibold text-ink/60">· {t.presence.people(count)}</span>
        </span>
        <Arrow />
      </summary>
      <div className="border-t-2 border-ink/10 px-4 pb-4 pt-3">{children}</div>
    </details>
  );
}

function Arrow() {
  return (
    <span aria-hidden className="ml-2 shrink-0 text-ink/40 transition-transform group-open:rotate-180">
      <ChevronIcon size={16} />
    </span>
  );
}

function Names({ people, empty }: { people: Pick<Attendee, "id" | "name">[]; empty: string }) {
  if (people.length === 0) return <p className="text-sm text-ink/50">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {people.map((p) => (
        <li key={p.id} className="rounded-full border-2 border-ink/15 bg-blush px-3 py-1 text-sm font-semibold text-ink">
          {p.name}
        </li>
      ))}
    </ul>
  );
}
