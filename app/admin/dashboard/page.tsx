"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import SleepingForm from "@/components/features/sleeping/SleepingForm";
import LoadFailed from "@/components/ui/LoadFailed";
import { BellIcon, CarIcon, TentIcon, UserIcon, HouseIcon, BinIcon } from "@/components/ui/icons";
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
        <h1 className="break-words font-display text-3xl leading-tight text-ink">
          {t.dashboard.hello(me?.name ?? "")} {weekend.emoji}
        </h1>
        <p className="mt-1 text-sm font-semibold text-ink/60">
          {startsAt > now ? t.dashboard.startsIn(days) : t.dashboard.started}
        </p>
      </div>

      {guests.value ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat
              href="/admin/guests"
              icon={<UserIcon size={20} />}
              value={guests.value.rows.length}
              label={t.dashboard.guests(guests.value.rows.length)}
            />
            {isOn("/cars") && (
              <Stat
                href="/cars"
                icon={<CarIcon size={20} />}
                value={guests.value.cars.length}
                label={t.dashboard.cars(guests.value.cars.length)}
                detail={t.news.freeSeats(allFreeSeats(guests.value.cars))}
              />
            )}
            {isOn("/sleeping") && (
              <Stat
                href="/sleeping"
                icon={<TentIcon size={20} />}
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
            <div key={i} className="h-28 animate-pulse rounded-sticker bg-ink/10" />
          ))}
        </div>
      )}

      <div className="space-y-3">
        <Link href="/admin/announcements">
          <Button variant="sun" fullWidth>
            <BellIcon size={18} />
            {t.dashboard.postNews}
          </Button>
        </Link>
        {weekend.lineup && (
          <Link href="/admin/lineup">
            <Button variant="cream" fullWidth>
              {weekend.lineup.emoji} {t.dashboard.editLineup}
            </Button>
          </Link>
        )}
        {isOn("/sleeping") && weekend.sleeping.includes("room") && (
          <Button variant="white" fullWidth onClick={() => setAddingRoom(true)}>
            <HouseIcon size={18} />
            {t.dashboard.addRoom}
          </Button>
        )}
      </div>

      <div className="space-y-3 border-t-2 border-ink/10 pt-3">
        <Button
          variant="white"
          fullWidth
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
        >
          {downloading ? t.dashboard.downloading : t.dashboard.download}
        </Button>
        {!confirmWipe ? (
          <Button variant="tomato" fullWidth onClick={() => setConfirmWipe(true)}>
            <BinIcon size={18} />
            {t.dashboard.wipeGuests}
          </Button>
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

const card = "flex min-h-28 flex-col justify-between gap-2 rounded-sticker border-3 border-ink bg-sun p-4 shadow-sticker text-ink";
const small = "text-[11px] font-extrabold uppercase leading-snug tracking-wide text-ink/70";

function Stat({
  href,
  icon,
  value,
  label,
  detail,
}: {
  href: string;
  icon: React.ReactNode;
  value: number;
  label: string;
  detail?: string;
}) {
  return (
    <Link href={href} className={card}>
      <span aria-hidden className="leading-none">{icon}</span>
      <span>
        <span className="block font-display text-3xl leading-none tabular-nums">{value}</span>{" "}
        <span className={`mt-1 block ${small}`}>{label}</span>
        {detail && <span className="block text-xs text-ink/60">{detail}</span>}
      </span>
    </Link>
  );
}

function LastNews({ dates }: { dates: string[] | undefined }) {
  // A pinned post comes first in the list, even when it is old.
  const last = dates?.toSorted().at(-1);
  return (
    <Link href="/admin/announcements" className={card}>
      <BellIcon size={20} />
      <span className={small}>
        {dates && (last ? t.dashboard.lastNews : t.dashboard.noNews)}
        {last && <span className="block text-sm normal-case tracking-normal text-ink">{timeAgo(last)}</span>}
      </span>
    </Link>
  );
}

/** Who still has something to sort out */
function Missing({ rows }: { rows: GuestRow[] }) {
  const lists = [
    { key: "travel", icon: <CarIcon size={16} />, say: t.dashboard.noTravel, variant: "blush" as const, who: (g: GuestRow) => isOn("/cars") && !g.travel },
    { key: "bed", icon: <TentIcon size={16} />, say: t.dashboard.noBed, variant: "blush" as const, who: (g: GuestRow) => isOn("/sleeping") && !g.bed },
    {
      key: "answer",
      icon: null,
      say: t.dashboard.noAnswer,
      variant: "tomato" as const,
      who: (g: GuestRow) => !moments.some((m) => g.moments.includes(m.key)),
    },
  ]
    .map((list) => ({ ...list, people: rows.filter(list.who) }))
    .filter((list) => list.people.length > 0);

  if (lists.length === 0)
    return (
      <p className="text-center text-sm font-semibold text-ink/60">
        {t.dashboard.allGood}
      </p>
    );

  return (
    <>
      {lists.map(({ key, icon, say, variant, people }) => (
        <section
          key={key}
          className={`rounded-sticker border-3 border-ink p-4 shadow-sticker ${
            variant === "tomato" ? "bg-tomato text-white" : "bg-blush text-ink"
          }`}
        >
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold">
            {icon}
            {say(people.length)}
          </h2>
          <ul className="flex flex-wrap gap-1.5">
            {people.map((p) => (
              <li
                key={p.id}
                className="break-words rounded-full border border-ink/20 bg-white px-2.5 py-0.5 text-xs font-semibold text-ink"
              >
                {p.name}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
