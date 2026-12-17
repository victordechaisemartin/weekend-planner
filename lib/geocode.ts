import type { Place } from "@/lib/data/types";
import { weekend } from "@/weekend.config";
import { ADDRESS_SEARCH } from "./map-services";

// Turns an address into a point on the map. This happens once, when someone
// saves an address. The point is saved with it, so looking at the map asks
// nothing from the search service.

type Coords = { lat: number; lng: number };

const plain = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

export function createPlaceFinder(options: {
  country: string;
  fetch?: typeof fetch;
  gapMs?: number;
}): (addresses: string[], known?: Place[]) => Promise<Place[]> {
  const { country, gapMs = ADDRESS_SEARCH.gapMs } = options;
  const answers = new Map<string, Coords | null>();
  let previous = 0;

  async function search(query: string): Promise<Coords | null> {
    const saved = answers.get(plain(query));
    if (saved !== undefined) return saved;

    const pause = previous + gapMs - Date.now();
    if (pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
    previous = Date.now();

    const params = new URLSearchParams({ q: query, format: "jsonv2", limit: "1" });
    const response = await (options.fetch ?? fetch)(`${ADDRESS_SEARCH.url}?${params}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Address search answered ${response.status}`);
    const [first] = (await response.json()) as { lat: string; lon: string }[];
    const coords = first ? { lat: Number(first.lat), lng: Number(first.lon) } : null;
    answers.set(plain(query), coords);
    return coords;
  }

  async function find(address: string): Promise<Coords | null> {
    // "Tours" alone could be anywhere, so the event's country goes first.
    if (country && !plain(address).includes(plain(country))) {
      const nearby = await search(`${address}, ${country}`);
      if (nearby) return nearby;
    }
    return search(address);
  }

  /** Never fails: a place that cannot be found is saved without its point. */
  return async (addresses, known = []) => {
    const places: Place[] = [];
    let unreachable = false;
    for (const address of addresses.map((a) => a.trim())) {
      const same = known.find((k) => k.address === address && k.lat !== null);
      let coords: Coords | null = null;
      if (!same && !unreachable) {
        try {
          coords = await find(address);
        } catch (error) {
          // Do not make someone wait again for each of their stops.
          unreachable = true;
          console.warn(error);
        }
      }
      places.push(same ?? { address, lat: coords?.lat ?? null, lng: coords?.lng ?? null });
    }
    return places;
  };
}

export const findPlaces = createPlaceFinder({ country: weekend.place.country });
