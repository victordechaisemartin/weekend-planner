"use client";

import { useMemo } from "react";
import { data } from "@/lib/data";
import { useLive } from "@/lib/data/hooks";
import { guestRows } from "@/lib/guests";

/** For the admin pages: everyone, with their journey and bed, always up to date */
export function useGuests() {
  const guests = useLive(data.attendance.list, data.attendance.subscribe);
  const cars = useLive(data.cars.list, data.cars.subscribe);
  const bikes = useLive(data.bikes.list, data.bikes.subscribe);
  const places = useLive(data.sleeping.list, data.sleeping.subscribe);

  const value = useMemo(
    () =>
      guests.value && cars.value && bikes.value && places.value
        ? {
            rows: guestRows(guests.value, cars.value, bikes.value, places.value),
            cars: cars.value,
            places: places.value,
          }
        : null,
    [guests.value, cars.value, bikes.value, places.value]
  );

  const parts = [guests, cars, bikes, places];
  return {
    value,
    failed: parts.some((part) => part.value === null && part.failed),
    reload: () => Promise.all(parts.map((part) => part.reload())),
  };
}
