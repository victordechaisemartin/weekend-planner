export type SitePin = {
  name: string;
  /** Position in the map image, from the top left corner of a 9355 × 6616 canvas */
  x: number;
  y: number;
  icon?: string;
  emoji?: string;
  labelColor: string;
  /** Draws a pulsing ring around the pin */
  highlighted?: boolean;
};

export const SITE_MAP_IMAGE = "/site-map.svg";

export const EXAMPLE_PINS: SitePin[] = [
  { name: "Entrée", x: 1250, y: 5450, emoji: "🌸", labelColor: "#F4A7B9" },
  { name: "Maison", x: 2350, y: 2350, emoji: "🏠", labelColor: "#C9B8E8" },
  { name: "Scène", x: 4900, y: 2050, emoji: "🎤", labelColor: "#F4A7B9", highlighted: true },
  { name: "Camping", x: 7450, y: 2450, emoji: "🏕️", labelColor: "#8FBC5A" },
  { name: "Étang", x: 6750, y: 4950, emoji: "🎣", labelColor: "#7EC8E3" },
  { name: "Terrain", x: 3900, y: 4750, emoji: "🎾", labelColor: "#8FBC5A" },
];
