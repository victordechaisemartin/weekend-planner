// One list for the whole app: the profile saves these keys and the admin pages
// count them. Their names are in lib/i18n.
export const DIETS = [
  { key: "vegetarian", emoji: "🥬" },
  { key: "no-pork", emoji: "🐷" },
  { key: "lactose", emoji: "🥛" },
] as const;

export type DietKey = (typeof DIETS)[number]["key"];
