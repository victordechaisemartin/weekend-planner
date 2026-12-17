import { describe, expect, it } from "vitest";
import type { Bike, Car } from "@/lib/data/types";
import { fanOut, planJourneys } from "./travel-map";

const place = (address: string, lat: number | null, lng: number | null) => ({ address, lat, lng });
const car = (id: string, over: Partial<Car> = {}): Car => ({
  id, driver: { id, name: id }, seats: 3, from: place("Paris", 48.85, 2.35), stops: [],
  departsAt: "2027-06-18T08:00:00Z", note: "", passengers: [], ...over,
});
const bike: Bike = {
  id: "bike", rider: { id: "r", name: "r" }, from: place("Paris", 48.8501, 2.3501),
  departsAt: null, model: "", note: "",
};

describe("travel map", () => {
  it("skips a stop that was not found, and keeps the numbers of the others", () => {
    const { journeys } = planJourneys([car("a", { stops: [place("?", null, null), place("Orléans", 47.9, 1.9)] })], []);
    expect(journeys[0].stops).toEqual([{ number: 2, address: "Orléans", point: [47.9, 1.9] }]);
  });

  it("lists journeys without a known start instead of dropping them", () => {
    const lost = car("lost", { from: place("?", null, null) });
    const { journeys, missing } = planJourneys([lost, car("a")], [{ ...bike, from: null }]);
    expect(journeys.map((j) => j.id)).toEqual(["a"]);
    expect(missing).toHaveLength(2);
  });

  it("keeps a point on the equator or the Greenwich line", () => {
    expect(planJourneys([car("a", { from: place("0", 0, 0) })], []).journeys).toHaveLength(1);
  });
});

describe("markers that overlap", () => {
  const drawn = (markers: { x: number; y: number }[]) =>
    fanOut(markers).map((shift, i) => ({ x: markers[i].x + shift.x, y: markers[i].y + shift.y }));

  it("leaves a lone marker in its place", () => {
    expect(fanOut([{ x: 10, y: 10 }, { x: 200, y: 10 }])).toEqual([{ x: 0, y: 0 }, { x: 0, y: 0 }]);
  });

  it.each([2, 3, 4, 7, 12])("shows all %i people who leave from one town", (n) => {
    const places = drawn(Array.from({ length: n }, (_, i) => ({ x: 100 + (i % 3), y: 100 + (i % 2) })));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) {
        expect(Math.hypot(places[i].x - places[j].x, places[i].y - places[j].y)).toBeGreaterThanOrEqual(40);
      }
    }
  });
});
