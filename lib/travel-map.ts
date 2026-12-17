import type { Bike, Car, Place } from "@/lib/data/types";

type Point = [lat: number, lng: number];

/** One person's journey, ready to be drawn. */
export type Journey = {
  id: string;
  start: Point;
  stops: { number: number; address: string; point: Point }[];
} & ({ kind: "car"; car: Car } | { kind: "bike"; bike: Bike });

const pointOf = (place: Place | null): Point | null =>
  place && place.lat !== null && place.lng !== null ? [place.lat, place.lng] : null;

/** Splits journeys into those that can be drawn and those without a known start. */
export function planJourneys(
  cars: Car[],
  bikes: Bike[]
): { journeys: Journey[]; missing: ({ car: Car } | { bike: Bike })[] } {
  const journeys: Journey[] = [];
  const missing: ({ car: Car } | { bike: Bike })[] = [];

  for (const car of cars) {
    const start = pointOf(car.from);
    if (!start) {
      missing.push({ car });
      continue;
    }
    const stops = car.stops.flatMap((place, i) => {
      const point = pointOf(place);
      return point ? [{ number: i + 1, address: place.address, point }] : [];
    });
    journeys.push({ kind: "car", id: car.id, car, start, stops });
  }
  for (const bike of bikes) {
    const start = pointOf(bike.from);
    if (!start) missing.push({ bike });
    else journeys.push({ kind: "bike", id: bike.id, bike, start, stops: [] });
  }
  return { journeys, missing };
}

type Pixel = { x: number; y: number };

/** Closer than this, two markers cover each other. */
const TOO_CLOSE = 40;
const PER_ROW = 3;
const STEP = { x: 60, y: 62 }; // leaves room for the names

/**
 * Friends often leave from the same town. Given where markers fall on the
 * screen, says how far to move each one so that all of them can be seen.
 */
export function fanOut(markers: Pixel[]): Pixel[] {
  const groups: number[][] = [];
  markers.forEach((marker, i) => {
    const near = groups.find(([first]) => {
      const other = markers[first];
      return Math.hypot(other.x - marker.x, other.y - marker.y) < TOO_CLOSE;
    });
    if (near) near.push(i);
    else groups.push([i]);
  });

  const shifts: Pixel[] = markers.map(() => ({ x: 0, y: 0 }));
  for (const group of groups) {
    if (group.length === 1) continue;
    const centre = markers[group[0]];
    const rows = Math.ceil(group.length / PER_ROW);
    group.forEach((index, i) => {
      const row = Math.floor(i / PER_ROW);
      const inRow = Math.min(PER_ROW, group.length - row * PER_ROW);
      const x = centre.x + ((i % PER_ROW) - (inRow - 1) / 2) * STEP.x;
      const y = centre.y + (row - (rows - 1) / 2) * STEP.y;
      shifts[index] = { x: Math.round(x - markers[index].x), y: Math.round(y - markers[index].y) };
    });
  }
  return shifts;
}
