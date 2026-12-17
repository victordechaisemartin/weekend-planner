"use client";

import { useState } from "react";
import Link from "next/link";
import BikeCard from "@/components/features/cars/BikeCard";
import BikeForm from "@/components/features/cars/BikeForm";
import CarCard from "@/components/features/cars/CarCard";
import CarForm from "@/components/features/cars/CarForm";
import LoadFailed from "@/components/ui/LoadFailed";
import PageHeader from "@/components/ui/PageHeader";
import PastelButton from "@/components/ui/PastelButton";
import { useToast } from "@/components/ui/Toast";
import { data, freeSeats, type Bike, type Car } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { explain, t } from "@/lib/i18n";
import { useEventStart } from "@/lib/useEventStart";

/** The form that is open, with what it changes ("new" when it adds one) */
type Open = { car: Car | "new" } | { bike: Bike | "new" } | null;

export default function CarsPage() {
  const { session, isAdmin } = useSession();
  const me = session?.status === "ready" ? session.guest.id : null;
  const cars = useLive(data.cars.list, data.cars.subscribe);
  const bikes = useLive(data.bikes.list, data.bikes.subscribe);
  const startsAt = useEventStart();
  const { toast, show } = useToast();
  const [open, setOpen] = useState<Open>(null);
  const [busy, setBusy] = useState(false);

  async function run(change: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await change();
      show(done);
    } catch (error) {
      show(explain(error));
    } finally {
      await Promise.all([cars.reload(), bikes.reload()]);
      setBusy(false);
    }
  }

  /** For the forms: an error goes back to the form, which stays open. */
  async function save(change: () => Promise<void>, done: string) {
    await change();
    setOpen(null);
    show(done);
    await Promise.all([cars.reload(), bikes.reload()]);
  }

  const free = cars.value?.reduce((sum, car) => sum + freeSeats(car), 0) ?? 0;
  const iDrive = cars.value?.some((c) => c.driver.id === me);
  const iRide = bikes.value?.some((b) => b.rider.id === me);

  return (
    <div className="min-h-screen bg-cream">
      <PageHeader title={t.travel.title} subtitle={t.travel.subtitle} />

      <div className="space-y-4 px-4 pb-10">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-charcoal">
          {cars.value && cars.value.length > 0 && (
            <>
              <span className="rounded-full bg-mint/60 px-3 py-1.5">🚗 {t.travel.cars(cars.value.length)}</span>
              <span className="rounded-full bg-mint/60 px-3 py-1.5">🌱 {t.news.freeSeats(free)}</span>
            </>
          )}
          <Link href="/map" className="ml-auto rounded-full px-1 py-1.5 underline underline-offset-2">
            🗺️ {t.travel.seeMap}
          </Link>
        </div>

        {cars.value === null && !cars.failed && <Loading />}
        {cars.value === null && cars.failed && <LoadFailed onRetry={cars.reload} />}
        {cars.value?.length === 0 && (
          <p className="py-10 text-center text-sm text-charcoal/70">{t.travel.noCars}</p>
        )}
        {cars.value?.map((car) => (
          <CarCard
            key={car.id}
            car={car}
            me={me}
            isAdmin={isAdmin}
            busy={busy}
            onJoin={() => run(() => data.cars.join(car.id), t.travel.joined)}
            onLeave={(guestId) =>
              run(
                () => data.cars.leave(car.id, guestId),
                guestId === me ? t.travel.left : t.travel.passengerRemoved
              )
            }
            onEdit={() => setOpen({ car })}
            onRemove={() => run(() => data.cars.remove(car.id), t.travel.carRemoved)}
          />
        ))}
        {cars.value && me && (
          <PastelButton fullWidth onClick={() => setOpen({ car: "new" })} className="text-charcoal">
            {iDrive ? t.travel.addAnotherCar : t.travel.addCar}
          </PastelButton>
        )}

        <section className="space-y-4 pt-4">
          <h2 className="font-bold text-charcoal">{t.travel.bikes}</h2>
          {bikes.value === null && bikes.failed && <LoadFailed onRetry={bikes.reload} />}
          {bikes.value?.length === 0 && (
            <p className="text-center text-sm text-charcoal/70">{t.travel.noBikes}</p>
          )}
          {bikes.value?.map((bike) => (
            <BikeCard
              key={bike.id}
              bike={bike}
              me={me}
              isAdmin={isAdmin}
              busy={busy}
              onEdit={() => setOpen({ bike })}
              onRemove={() => run(() => data.bikes.remove(bike.id), t.travel.bikeRemoved)}
            />
          ))}
          {bikes.value && me && !iRide && (
            <PastelButton variant="lavender" fullWidth onClick={() => setOpen({ bike: "new" })}>
              {t.travel.addBike}
            </PastelButton>
          )}
        </section>
      </div>

      {open && "car" in open && (
        <CarForm
          car={open.car === "new" ? undefined : open.car}
          startsAt={startsAt}
          onClose={() => setOpen(null)}
          onSave={(draft) => {
            const { car } = open;
            return car === "new"
              ? save(() => data.cars.add(draft), t.travel.carAdded)
              : save(() => data.cars.update(car.id, draft), t.travel.carUpdated);
          }}
        />
      )}
      {open && "bike" in open && (
        <BikeForm
          bike={open.bike === "new" ? undefined : open.bike}
          startsAt={startsAt}
          onClose={() => setOpen(null)}
          onSave={(draft) => {
            const { bike } = open;
            return bike === "new"
              ? save(() => data.bikes.add(draft), t.travel.bikeAdded)
              : save(() => data.bikes.update(bike.id, draft), t.travel.bikeUpdated);
          }}
        />
      )}
      {toast}
    </div>
  );
}

function Loading() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1].map((i) => (
        <div key={i} className="h-48 animate-pulse rounded-3xl bg-pink/20" />
      ))}
    </div>
  );
}
