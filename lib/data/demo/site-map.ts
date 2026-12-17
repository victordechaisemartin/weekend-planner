import type { DemoState } from "@/lib/example/weekend";
import { DataError } from "../clean";
import { cleanPin, type SiteMapSource } from "../site-map";
import { asDataUrl } from "./picture";

/** The plan of the venue, with the same rules as the database */
export function createSiteMap(demo: {
  weekend: () => DemoState;
  change: (next: Partial<DemoState>) => void;
  requireAdmin: () => void;
  subscribe: (onChange: () => void) => () => void;
}): SiteMapSource {
  const { weekend, change, requireAdmin, subscribe } = demo;

  function requirePin(id: string) {
    if (!weekend().pins.some((p) => p.id === id)) throw new DataError("not_found");
  }

  return {
    siteMap: {
      async get() {
        const { sitePicture: picture, pins } = weekend();
        return { picture, pins };
      },
      async setPicture(picture) {
        requireAdmin();
        change({
          sitePicture: picture && {
            url: await asDataUrl(picture.file),
            width: picture.width,
            height: picture.height,
          },
        });
      },
      async addPin(draft) {
        requireAdmin();
        change({ pins: [...weekend().pins, { id: crypto.randomUUID(), ...cleanPin(draft) }] });
      },
      async updatePin(id, draft) {
        requireAdmin();
        requirePin(id);
        const fields = cleanPin(draft);
        change({ pins: weekend().pins.map((p) => (p.id === id ? { ...p, ...fields } : p)) });
      },
      async removePin(id) {
        requireAdmin();
        requirePin(id);
        change({ pins: weekend().pins.filter((p) => p.id !== id) });
      },
      subscribe,
    },
  };
}
