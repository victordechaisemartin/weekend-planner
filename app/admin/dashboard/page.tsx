"use client";

import { useState } from "react";
import Link from "next/link";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import SleepingForm from "@/components/features/sleeping/SleepingForm";
import LoadFailed from "@/components/ui/LoadFailed";
import { useChanges } from "@/components/ui/useChanges";
import { data } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { downloadFile } from "@/lib/download";
import { allFreeBeds, allFreeSeats, type GuestRow } from "@/lib/guests";
import { moments, t, timeAgo } from "@/lib/i18n";
import { isOn } from "@/lib/routes";
import { useEventStart } from "@/lib/useEventStart";
import { useGuests } from "@/lib/useGuests";
import { slug } from "@/lib/weekend";
import { weekend } from "@/weekend.config";

const DAY = 86_400_000;
const action =
  "flex w-full items-center justify-center gap-2 rounded-full px-4 py-4 text-base font-bold text-charcoal shadow-md transition-transform active:scale-95";

export default function DashboardPage() {
  const { session } = useSession();
  const guests = useGuests();
  const news = useLive(data.news.list, data.news.subscribe);
  const { save, toast } = useChanges(guests.reload);
  const startsAt = Date.parse(useEventStart());
  const [now] = useState(() => Date.now());
  const [addingRoom, setAddingRoom] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const me = session?.status === "ready" ? session.guest : null;
  const days = Math.ceil((startsAt - now) / DAY);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="break-words font-[family-name:var(--font-lilita)] text-3xl uppercase leading-tight text-charcoal">
          {t.dashboard.hello(me?.name ?? "")} {weekend.emoji}
        </h1>
        <p className="mt-1 text-sm font-medium text-charcoal/75">
          {startsAt > now ? t.dashboard.startsIn(days) : t.dashboard.started}
        </p>
      </div>

      {guests.value ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat
              href="/admin/guests"
              emoji="🌸"
              value={guests.value.rows.length}
              label={t.dashboard.guests(guests.value.rows.length)}
            />
            {isOn("/cars") && (
              <Stat
                href="/cars"
                emoji="🚗"
                value={guests.value.cars.length}
                label={t.dashboard.cars(guests.value.cars.length)}
                detail={t.news.freeSeats(allFreeSeats(guests.value.cars))}
              />
            )}
            {isOn("/sleeping") && (
              <Stat
                href="/sleeping"
                emoji="⛺"
                value={guests.value.places.length}
                label={t.dashboard.sleeping(guests.value.places.length)}
                detail={t.sleeping.free(allFreeBeds(guests.value.places))}
              />
            )}
            <LastNews dates={news.value?.map((post) => post.createdAt)} />
          </div>
          <Missing rows={guests.value.rows} />
        </>
      ) : guests.failed ? (
        <LoadFailed onRetry={guests.reload} />
      ) : (
        <div className="grid grid-cols-2 gap-3" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-3xl bg-pink/20" />
          ))}
        </div>
      )}

      <div className="space-y-3">
        <Link href="/admin/announcements" className={`${action} bg-pink`}>
          📢 {t.dashboard.postNews}
        </Link>
        {weekend.lineup && (
          <Link href="/admin/lineup" className={`${action} bg-lavender`}>
            {weekend.lineup.emoji} {t.dashboard.editLineup}
          </Link>
        )}
        {isOn("/sleeping") && weekend.sleeping.includes("room") && (
          <button type="button" onClick={() => setAddingRoom(true)} className={`${action} bg-mint`}>
            🏠 {t.dashboard.addRoom}
          </button>
        )}
      </div>

      <div className="space-y-3 border-t border-charcoal/10 pt-3">
        <button
          type="button"
          disabled={downloading}
          onClick={async () => {
            setDownloading(true);
            const [attendance, cars, bikes, sleeping, planning, news, lineup] = await Promise.all([
              data.attendance.list(),
              isOn("/cars") ? data.cars.list() : [],
              isOn("/cars") ? data.bikes.list() : [],
              isOn("/sleeping") ? data.sleeping.list() : [],
              data.planning.get(),
              data.news.list(),
              data.lineup.list(),
            ]);
            const json = JSON.stringify({ attendance, cars, bikes, sleeping, planning, news, lineup }, null, 2);
            downloadFile(`${slug(weekend.name)}-data.json`, new Blob([json], { type: "application/json" }));
            setDownloading(false);
          }}
          className={`${action} bg-mint`}
        >
          {downloading ? t.dashboard.downloading : t.dashboard.download}
        </button>
        {!confirmWipe ? (
          <button type="button" onClick={() => setConfirmWipe(true)} className={`${action} bg-pink/50`}>
            {t.dashboard.wipeGuests}
          </button>
        ) : (
          <ConfirmPanel
            question={t.dashboard.wipeConfirm}
            yes={t.dashboard.wipeYes}
            busy={false}
            onYes={() => {
              save(() => data.admin.wipeGuests(), t.dashboard.wiped, () => setConfirmWipe(false));
            }}
            onCancel={() => setConfirmWipe(false)}
          />
        )}
      </div>

      {addingRoom && (
        <SleepingForm
          kinds={["room"]}
          myPlace={guests.value?.rows.find((row) => row.id === me?.id)?.bed ?? undefined}
          onClose={() => setAddingRoom(false)}
          onSave={(draft, hostSleepsHere) =>
            save(() => data.sleeping.add(draft, hostSleepsHere), t.sleeping.added, () => setAddingRoom(false))
          }
        />
      )}
      {toast}
    </div>
  );
}

const card = "flex min-h-28 flex-col justify-between gap-2 rounded-3xl bg-pink/20 p-4 text-charcoal shadow-sm";
const small = "text-[11px] font-extrabold uppercase leading-snug tracking-wide text-charcoal/75";

function Stat({
  href,
  emoji,
  value,
  label,
  detail,
}: {
  href: string;
  emoji: string;
  value: number;
  label: string;
  detail?: string;
}) {
  return (
    <Link href={href} className={card}>
      <span aria-hidden className="text-xl leading-none">
        {emoji}
      </span>
      <span>
        <span className="block text-3xl font-black leading-none tabular-nums">{value}</span>{" "}
        <span className={`mt-1 block ${small}`}>{label}</span>
        {detail && <span className="block text-xs text-charcoal/75">{detail}</span>}
      </span>
    </Link>
  );
}

function LastNews({ dates }: { dates: string[] | undefined }) {
  // A pinned post comes first in the list, even when it is old.
  const last = dates?.toSorted().at(-1);
  return (
    <Link href="/admin/announcements" className={card}>
      <span aria-hidden className="text-xl leading-none">
        📢
      </span>
      <span className={small}>
        {dates && (last ? t.dashboard.lastNews : t.dashboard.noNews)}
        {last && <span className="block text-sm normal-case tracking-normal text-charcoal">{timeAgo(last)}</span>}
      </span>
    </Link>
  );
}

/** Who still has something to sort out */
function Missing({ rows }: { rows: GuestRow[] }) {
  const lists = [
    { emoji: "🚗", say: t.dashboard.noTravel, color: "bg-pink/25", who: (g: GuestRow) => isOn("/cars") && !g.travel },
    { emoji: "⛺", say: t.dashboard.noBed, color: "bg-lavender/35", who: (g: GuestRow) => isOn("/sleeping") && !g.bed },
    {
      emoji: "🗓️",
      say: t.dashboard.noAnswer,
      color: "bg-mint/50",
      who: (g: GuestRow) => !moments.some((m) => g.moments.includes(m.key)),
    },
  ]
    .map((list) => ({ ...list, people: rows.filter(list.who) }))
    .filter((list) => list.people.length > 0);

  if (lists.length === 0) return <p className="text-center text-sm text-charcoal/75">✅ {t.dashboard.allGood}</p>;
  return lists.map(({ emoji, say, color, people }) => (
    <section key={emoji} className={`rounded-3xl p-4 shadow-sm ${color}`}>
      <h2 className="mb-2 text-sm font-bold text-charcoal">
        <span aria-hidden>{emoji}</span> {say(people.length)}
      </h2>
      <ul className="flex flex-wrap gap-1.5">
        {people.map((p) => (
          <li key={p.id} className="break-words rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-charcoal">
            {p.name}
          </li>
        ))}
      </ul>
    </section>
  ));
}
