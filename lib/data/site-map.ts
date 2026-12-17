import { cleanName, cleanText, DataError } from "./clean";
import type { Subscribe } from "./types";

export type Picture = { url: string; width: number; height: number };
/** A picture that is ready to be saved */
export type NewPicture = { file: Blob; width: number; height: number };

export type Pin = {
  id: string;
  name: string;
  emoji: string;
  /** From 0 to 1, from the top left corner, so a picture of another size keeps its pins */
  x: number;
  y: number;
  color: string;
  /** Draws a moving ring around the pin */
  highlighted: boolean;
};
export type PinDraft = Omit<Pin, "id">;

export type SiteMap = { picture: Picture | null; pins: Pin[] };

export type SiteMapSource = {
  siteMap: {
    get: () => Promise<SiteMap>;
    /** Everything below is for admins. The pins stay when the picture changes. */
    setPicture: (picture: NewPicture | null) => Promise<void>;
    addPin: (draft: PinDraft) => Promise<void>;
    updatePin: (id: string, draft: PinDraft) => Promise<void>;
    removePin: (id: string) => Promise<void>;
    subscribe: Subscribe;
  };
};

export const PIN_NAME_MAX = 24;
const EMOJI_MAX = 16;
/** Names are in lib/i18n. Dark text stays readable on all of them. */
export const PIN_COLORS = {
  pink: "#F4A7B9",
  lavender: "#C9B8E8",
  mint: "#B8E4D8",
  yellow: "#F9E2AE",
  blue: "#A9DCEB",
  white: "#FFFFFF",
} as const;
export type PinColor = keyof typeof PIN_COLORS;

export function cleanPin({ name, emoji, x, y, color, highlighted }: PinDraft): PinDraft {
  if (![x, y].every((n) => n >= 0 && n <= 1)) throw new DataError("invalid", "Outside the picture");
  if (!/^#[0-9A-F]{6}$/i.test(color)) throw new DataError("invalid", "Unusable colour");
  return {
    name: cleanName(name, PIN_NAME_MAX),
    emoji: cleanText(emoji, EMOJI_MAX) || "📍",
    x,
    y,
    color,
    highlighted,
  };
}
