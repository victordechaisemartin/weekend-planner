import { describe, expect, it } from "vitest";
import type { Attendee, Bike, Car, SleepingPlace } from "./data/types";
import { allFreeBeds, allFreeSeats, guestRows } from "./guests";

const person = (id: string) => ({ id, name: id.toUpperCase() });
const guest = (id: string): Attendee => ({
  ...person(id), diets: [], beer: 0, wine: 0, spirits: 0, snores: false, moments: [],
});
const car = (driver: string, seats: number, ...passengers: string[]) =>
  ({ id: `car-${driver}`, driver: person(driver), seats, passengers: passengers.map(person) }) as Car;
const place = (host: string, capacity: number, ...sleepers: string[]) =>
  ({ id: `bed-${host}`, host: person(host), capacity, sleepers: sleepers.map(person) }) as SleepingPlace;

const cars = [car("a", 2, "b", "c"), car("c", 3)];
const places = [place("a", 2, "b"), place("b", 4)];
const rows = guestRows(
  ["a", "b", "c", "d", "e"].map(guest),
  cars,
  [{ id: "bike", rider: person("d") } as Bike],
  places
);

describe("guestRows", () => {
  it("finds how each guest comes", () => {
    const how = rows.map(({ travel }) => travel && ("car" in travel ? travel.car.id : "bike"));
    // c has a seat with a, but drives
    expect(how).toEqual(["car-a", "car-a", "car-c", "bike", null]);
  });
  it("gives a bed to those who sleep there, not to a host who lends it", () => {
    expect(rows.map((r) => r.bed?.id ?? null)).toEqual([null, "bed-a", null, null, null]);
  });
});

describe("what is left", () => {
  it("is counted place by place, so a full car does not hide free seats", () => {
    expect(allFreeSeats([...cars, car("x", 1, "d", "e")])).toBe(3);
    expect(allFreeBeds(places)).toBe(5);
  });
});
