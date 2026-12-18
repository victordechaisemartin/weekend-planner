"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import LoadFailed from "@/components/ui/LoadFailed";
import { data } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { explain, t } from "@/lib/i18n";
import { planJourneys } from "@/lib/travel-map";

const Waiting = () => <div className="h-full animate-pulse rounded-sticker border-3 border-ink/20 bg-sun/20" aria-hidden />;
const TravelMap = dynamic(() => import("@/components/features/map/TravelMap"), {
  ssr: false,
  loading: Waiting,
});

export default function TravelTab({ onMessage }: { onMessage: (text: string) => void }) {
  const { session } = useSession();
  const me = session?.status === "ready" ? session.guest.id : null;
  const cars = useLive(data.cars.list, data.cars.subscribe);
  const bikes = useLive(data.bikes.list, data.bikes.subscribe);
  const [busy, setBusy] = useState(false);

  const plan = useMemo(
    () => (cars.value && bikes.value ? planJourneys(cars.value, bikes.value) : null),
    [cars.value, bikes.value]
  );

  async function join(carId: string) {
    setBusy(true);
    try {
      await data.cars.join(carId);
      onMessage(t.travel.joined);
    } catch (error) {
      onMessage(explain(error));
    } finally {
      await cars.reload();
      setBusy(false);
    }
  }

  return (
    <>
      {/* "isolate" keeps Leaflet's layers below the navigation bar. */}
      <section
        aria-label={t.map.label}
        className="relative isolate h-[calc(100dvh-22rem)] min-h-[22rem] overflow-hidden rounded-sticker border-3 border-ink bg-white shadow-sticker"
      >
        {plan ? (
          <TravelMap journeys={plan.journeys} me={me} busy={busy} onJoin={join} />
        ) : cars.failed || bikes.failed ? (
          <LoadFailed
            onRetry={() => {
              void cars.reload();
              void bikes.reload();
            }}
          />
        ) : (
          <Waiting />
        )}
      </section>

      {plan && plan.journeys.length === 0 && plan.missing.length === 0 && (
        <p className="text-center text-sm text-ink/60">{t.map.empty}</p>
      )}
      {plan && plan.missing.length > 0 && (
        <section className="sticker p-4 text-sm text-ink">
          <h2 className="font-extrabold">{t.map.missing}</h2>
          <p className="text-xs text-ink/60">{t.map.missingHint}</p>
          <ul className="mt-2 space-y-1">
            {plan.missing.map((m) =>
              "car" in m ? (
                <li key={m.car.id} className="break-words">
                  {t.travel.carOf(m.car.driver.name)} · {m.car.from.address}
                </li>
              ) : (
                <li key={m.bike.id} className="break-words">
                  {m.bike.rider.name}
                  {m.bike.from && ` · ${m.bike.from.address}`}
                </li>
              )
            )}
          </ul>
        </section>
      )}

      <p className="text-center">
        <Link href="/cars" className="text-sm font-bold text-ink underline underline-offset-2">
          {t.map.toCars}
        </Link>
      </p>
    </>
  );
}
