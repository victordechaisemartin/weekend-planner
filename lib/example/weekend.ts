import type { Language } from "@/lib/weekend";
import type { DrinkLevel, ReactionEmoji } from "@/lib/data/types";
import type { DietKey } from "@/lib/diets";

// The fictional weekend behind the demo. Everyone here is invented, and cars
// leave from public places.

export type DemoState = {
  guests: {
    id: string;
    name: string;
    diets: string[];
    beer: DrinkLevel;
    wine: DrinkLevel;
    spirits: DrinkLevel;
    snores: boolean;
  }[];
  attendance: { guestId: string; moment: string }[];
  adminIds: string[];
  announcements: { id: string; message: string; pinned: boolean; createdAt: string }[];
  reactions: { announcementId: string; guestId: string; emoji: ReactionEmoji }[];
  cars: { id: string; driverId: string; seats: number }[];
  carPassengers: { carId: string; guestId: string }[];
};

/** The two people a demo visitor can be. */
export const DEMO_ADMIN = "alix";
export const DEMO_GUEST = "basile";

/**
 * `there` says which moments they come for, in the order of the settings file:
 * "all", "late" (misses the first one), "short" (leaves before the last two),
 * or "unknown" (has not answered).
 */
type Person = {
  name: string;
  diets?: DietKey[];
  drinks: [beer: DrinkLevel, wine: DrinkLevel, spirits: DrinkLevel];
  snores?: boolean;
  there: "all" | "late" | "short" | "unknown";
};

const PEOPLE: Person[] = [
  { name: "Alix", diets: ["vegetarian"], drinks: [1, 2, 0], there: "all" },
  { name: "Basile", drinks: [2, 1, 1], snores: true, there: "all" },
  { name: "Chloé", diets: ["lactose"], drinks: [0, 2, 0], there: "short" },
  { name: "Dorian", drinks: [3, 0, 2], there: "late" },
  { name: "Emma", diets: ["vegetarian", "lactose"], drinks: [0, 0, 0], there: "all" },
  { name: "Farid", diets: ["no-pork"], drinks: [0, 0, 0], there: "all" },
  { name: "Gaëlle", drinks: [1, 1, 1], there: "unknown" },
  { name: "Hugo", drinks: [2, 0, 1], snores: true, there: "late" },
  { name: "Inès", diets: ["no-pork"], drinks: [0, 1, 0], there: "short" },
  { name: "Jules", drinks: [3, 1, 3], there: "all" },
  { name: "Katia", diets: ["vegetarian"], drinks: [1, 3, 0], there: "short" },
  { name: "Léon", drinks: [2, 2, 0], there: "unknown" },
];

function momentsOf(there: Person["there"], moments: string[]): string[] {
  switch (there) {
    case "all":
      return moments;
    case "late":
      return moments.slice(1);
    case "short":
      return moments.slice(0, Math.max(1, moments.length - 2));
    case "unknown":
      return [];
  }
}

const idOf = (name: string) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const MESSAGES: Record<Language, { welcome: string; seats: string; planning: string }> = {
  fr: {
    welcome:
      "BIENVENUE À TOUS\n\nOn a hâte de vous voir ! À mettre dans le sac :\n🎒 Un duvet et un oreiller\n🔦 Une lampe de poche\n🌼 Votre plus belle tenue fleurie\n\nArrivée possible dès 17h.",
    seats: "Il reste des places dans la voiture d'Emma, au départ de la gare de Nantes. Faites-lui signe !",
    planning: "Le planning est presque prêt. Une idée d'activité ? Dites-le à Alix.",
  },
  en: {
    welcome:
      "WELCOME EVERYONE\n\nWe can't wait to see you! Things to pack:\n🎒 A sleeping bag and a pillow\n🔦 A torch\n🌼 Your best floral outfit\n\nYou can arrive from 5 pm.",
    seats: "There are seats left in Emma's car, leaving from Nantes station. Give her a shout!",
    planning: "The schedule is almost ready. Got an idea for an activity? Tell Alix.",
  },
};

export function exampleWeekend(now: Date, language: Language, moments: string[]): DemoState {
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
  const text = MESSAGES[language];
  return {
    guests: PEOPLE.map(({ name, diets = [], drinks: [beer, wine, spirits], snores = false }) => ({
      id: idOf(name), name, diets, beer, wine, spirits, snores,
    })),
    attendance: PEOPLE.flatMap(({ name, there }) =>
      momentsOf(there, moments).map((moment) => ({ guestId: idOf(name), moment }))
    ),
    adminIds: [DEMO_ADMIN],
    announcements: [
      { id: "welcome", message: text.welcome, pinned: true, createdAt: hoursAgo(72) },
      { id: "seats", message: text.seats, pinned: false, createdAt: hoursAgo(5) },
      { id: "planning", message: text.planning, pinned: false, createdAt: hoursAgo(28) },
    ],
    reactions: [
      ...["alix", "chloe", "emma", "hugo"].map((guestId) => ({
        announcementId: "welcome", guestId, emoji: "🌸" as const,
      })),
      { announcementId: "welcome", guestId: "ines", emoji: "🎉" },
      { announcementId: "welcome", guestId: "leon", emoji: "🎉" },
      { announcementId: "seats", guestId: "farid", emoji: "❤️" },
    ],
    cars: [
      { id: "car-chloe", driverId: "chloe", seats: 3 },
      { id: "car-emma", driverId: "emma", seats: 4 },
      { id: "car-hugo", driverId: "hugo", seats: 2 },
    ],
    carPassengers: [
      { carId: "car-chloe", guestId: "alix" },
      { carId: "car-chloe", guestId: "dorian" },
      { carId: "car-chloe", guestId: "gaelle" },
      { carId: "car-emma", guestId: "farid" },
      { carId: "car-hugo", guestId: "ines" },
    ],
  };
}
