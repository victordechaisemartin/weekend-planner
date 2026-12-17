"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import LoadFailed from "@/components/ui/LoadFailed";
import PageHeader from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { data } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { explain, t } from "@/lib/i18n";
import { planJourneys } from "@/lib/travel-map";

const Waiting = () => <div className="h-full animate-pulse bg-pink/20" aria-hidden />;
const TravelMap = dynamic(() => import("@/components/features/map/TravelMap"), {
  ssr: false,
  loading: Waiting,
});

const tab = "flex-1 rounded-full py-2.5 text-center text-sm font-semibold";

export default function MapPage() {
  const { session } = useSession();
  const me = session?.status === "ready" ? session.guest.id : null;
  const cars = useLive(data.cars.list, data.cars.subscribe);
  const bikes = useLive(data.bikes.list, data.bikes.subscribe);
  const { toast, show } = useToast();
  const [busy, setBusy] = useState(false);

  const plan = useMemo(
    () => (cars.value && bikes.value ? planJourneys(cars.value, bikes.value) : null),
    [cars.value, bikes.value]
  );

  async function join(carId: string) {
    setBusy(true);
    try {
      await data.cars.join(carId);
      show(t.travel.joined);
    } catch (error) {
      show(explain(error));
    } finally {
      await cars.reload();
      setBusy(false);
    }
  }

  return (
    <div className="bg-cream">
      <PageHeader title={t.map.title} subtitle={t.map.subtitle} className="pb-3 pt-6" />

      <div className="space-y-4 px-4 pb-8">
        {/* The map of the venue takes the second place once it is converted. */}
        <div className="flex gap-2">
          <span aria-current="true" className={`${tab} bg-pink text-charcoal`}>
            🚗 {t.map.travel}
          </span>
          <span title={t.common.comingSoon} className={`${tab} border border-charcoal/15 text-charcoal/30`}>
            🌸 {t.map.site}
            <span className="sr-only"> ({t.common.comingSoon})</span>
          </span>
        </div>

        {/* "isolate" keeps Leaflet's layers below the navigation bar. */}
        <section
          aria-label={t.map.label}
          className="relative isolate h-[calc(100dvh-22rem)] min-h-[22rem] overflow-hidden rounded-3xl bg-white shadow-sm"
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
          <p className="text-center text-sm text-charcoal/70">{t.map.empty}</p>
        )}
        {plan && plan.missing.length > 0 && (
          <section className="rounded-3xl bg-white p-4 text-sm text-charcoal shadow-sm">
            <h2 className="font-bold">{t.map.missing}</h2>
            <p className="text-xs text-charcoal/70">{t.map.missingHint}</p>
            <ul className="mt-2 space-y-1">
              {plan.missing.map((m) =>
                "car" in m ? (
                  <li key={m.car.id} className="break-words">
                    🚗 {t.travel.carOf(m.car.driver.name)} · {m.car.from.address}
                  </li>
                ) : (
                  <li key={m.bike.id} className="break-words">
                    🚲 {m.bike.rider.name}
                    {m.bike.from && ` · ${m.bike.from.address}`}
                  </li>
                )
              )}
            </ul>
          </section>
        )}

        <p className="text-center">
          <Link href="/cars" className="text-sm text-charcoal underline underline-offset-2">
            {t.map.toCars}
          </Link>
        </p>
      </div>
      {toast}
    </div>
  );
}
