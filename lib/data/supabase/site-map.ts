import type { SupabaseClient } from "@supabase/supabase-js";
import type { DataError } from "../clean";
import { cleanPin, type Pin, type SiteMapSource } from "../site-map";
import type { Subscribe } from "../types";

type PictureRow = { picture_path: string; width: number; height: number };

/** The plan of the venue: one picture, and the pins on it */
export function createSiteMap(
  client: SupabaseClient,
  tools: {
    updateRow: (table: "map_pins", id: string, fields: object) => Promise<void>;
    removeRow: (table: "map_pins", id: string) => Promise<void>;
    uploadPhoto: (photo: Blob, folder: "site-map") => Promise<string>;
    deletePhoto: (path: string | null | undefined) => Promise<void>;
    photoUrl: (path: string) => string;
    requireOneRow: (rows: unknown[] | null) => void;
    listenTo: (channel: string, tables: string[]) => Subscribe;
    toDataError: (error: { code?: string; message: string }) => DataError;
  }
): SiteMapSource {
  const { updateRow, removeRow, toDataError } = tools;

  async function readPicture(): Promise<PictureRow | null> {
    const { data, error } = await client
      .from("site_map")
      .select("picture_path, width, height")
      .maybeSingle<PictureRow>();
    if (error) throw toDataError(error);
    return data;
  }

  return {
    siteMap: {
      async get() {
        const [row, pins] = await Promise.all([
          readPicture(),
          client
            .from("map_pins")
            .select("id, name, emoji, x, y, color, highlighted")
            .order("name")
            .returns<Pin[]>(),
        ]);
        if (pins.error) throw toDataError(pins.error);
        return {
          picture: row && {
            url: tools.photoUrl(row.picture_path),
            width: row.width,
            height: row.height,
          },
          pins: pins.data,
        };
      },

      async setPicture(picture) {
        const before = await readPicture();
        if (picture) {
          const { file, width, height } = picture;
          const picture_path = await tools.uploadPhoto(file, "site-map");
          const { error } = await client
            .from("site_map")
            .upsert({ only_row: true, picture_path, width, height });
          if (error) {
            await tools.deletePhoto(picture_path);
            throw toDataError(error);
          }
        } else {
          const { data, error } = await client
            .from("site_map")
            .delete()
            .eq("only_row", true)
            .select("only_row");
          if (error) throw toDataError(error);
          // Nothing to remove is fine: another admin may have been faster.
          if (before) tools.requireOneRow(data);
        }
        await tools.deletePhoto(before?.picture_path);
      },

      async addPin(draft) {
        const { error } = await client.from("map_pins").insert(cleanPin(draft));
        if (error) throw toDataError(error);
      },
      updatePin: async (id, draft) => updateRow("map_pins", id, cleanPin(draft)),
      removePin: (id) => removeRow("map_pins", id),
      subscribe: tools.listenTo("site-map", ["site_map", "map_pins"]),
    },
  };
}
