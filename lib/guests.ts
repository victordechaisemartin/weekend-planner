import { freeBeds, freeSeats, type Attendee, type Bike, type Car, type SleepingPlace } from "@/lib/data/types";

export type GuestRow = Attendee & {
  /** The car they drive, else the one they sit in, else their bike */
  travel: { car: Car } | { bike: Bike } | null;
  bed: SleepingPlace | null;
};

/** Everyone, with how they come and where they sleep */
export function guestRows(
  guests: Attendee[],
  cars: Car[],
  bikes: Bike[],
  places: SleepingPlace[]
): GuestRow[] {
  return guests.map((guest) => {
    const isMe = (person: { id: string }) => person.id === guest.id;
    const car = cars.find((c) => isMe(c.driver)) ?? cars.find((c) => c.passengers.some(isMe));
    const bike = bikes.find((b) => isMe(b.rider));
    return {
      ...guest,
      travel: car ? { car } : bike ? { bike } : null,
      bed: places.find((p) => p.sleepers.some(isMe)) ?? null,
    };
  });
}

const total = <T>(list: T[], count: (item: T) => number) => list.reduce((sum, item) => sum + count(item), 0);
export const allFreeSeats = (cars: Car[]) => total(cars, freeSeats);
export const allFreeBeds = (places: SleepingPlace[]) => total(places, freeBeds);
