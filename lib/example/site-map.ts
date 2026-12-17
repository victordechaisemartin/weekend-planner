import { PIN_COLORS, type Pin, type Picture } from "@/lib/data/site-map";
import type { Language } from "@/lib/weekend";

/** Drawn for the template: public/site-map.svg */
export const examplePicture: Picture = { url: "/site-map.svg", width: 9355, height: 6616 };

const PINS: [id: string, names: Record<Language, string>, emoji: string, x: number, y: number, color: string][] = [
  ["entrance", { fr: "Entrée", en: "Entrance" }, "🌸", 0.134, 0.824, PIN_COLORS.pink],
  ["house", { fr: "Maison", en: "House" }, "🏠", 0.251, 0.355, PIN_COLORS.lavender],
  ["stage", { fr: "Scène", en: "Stage" }, "🎤", 0.524, 0.31, PIN_COLORS.pink],
  ["camping", { fr: "Camping", en: "Campsite" }, "🏕️", 0.796, 0.37, PIN_COLORS.mint],
  ["pond", { fr: "Étang", en: "Pond" }, "🎣", 0.722, 0.748, PIN_COLORS.blue],
  ["court", { fr: "Terrain", en: "Court" }, "🎾", 0.417, 0.718, PIN_COLORS.mint],
];

export function examplePins(language: Language): Pin[] {
  return PINS.map(([id, names, emoji, x, y, color]) => ({
    id, name: names[language], emoji, x, y, color, highlighted: id === "stage",
  }));
}
