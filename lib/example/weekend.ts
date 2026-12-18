import type { Language } from "@/lib/weekend";
import type {
  Activity,
  Artist,
  BikeDraft,
  CarDraft,
  DrinkLevel,
  Picture,
  Pin,
  ReactionEmoji,
  SleepingDraft,
} from "@/lib/data/types";
import type { DietKey } from "@/lib/diets";

import { exampleGames, type GamesState } from "./games";
import { examplePicture, examplePins } from "./site-map";

// The fictional weekend behind the demo. Everyone here is invented, and cars
// leave from public places.

export type DinnerVoteState = {
  id: string;
  question: string;
  options: { id: string; label: string; position: number }[];
  /** guestId → optionId */
  ballots: { guestId: string; optionId: string }[];
} | null;

export type DemoState = GamesState & {
  dinnerVote: DinnerVoteState;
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
  cars: ({ id: string; driverId: string } & CarDraft)[];
  /** In the order they joined */
  carPassengers: { carId: string; guestId: string }[];
  bikes: ({ id: string; riderId: string } & BikeDraft)[];
  sleepingPlaces: ({ id: string; hostId: string } & SleepingDraft)[];
  sleepers: { placeId: string; guestId: string }[];
  /** In the order they are shown */
  artists: Artist[];
  planningVisible: boolean;
  activities: Activity[];
  sitePicture: Picture | null;
  pins: Pin[];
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

/** Drawn for the template: public/artists. The last one is still a secret. */
const ARTISTS: Record<Language, [id: string, name: string, alias: string, style: string][]> = {
  fr: [
    ["daisy", "DJ Pétale", "alias Marguerite des Platines", "House champêtre"],
    ["sunflower", "MC Tournesol", "toujours face au soleil", "Disco d'été"],
    ["poppies", "Les Coquelicots", "duo acoustique", "Folk des talus"],
    ["lavender", "Lady Lavande", "la voix de la nuit", "Électro douce"],
  ],
  en: [
    ["daisy", "DJ Petal", "a.k.a. Daisy Decks", "Garden house"],
    ["sunflower", "MC Sunflower", "always facing the sun", "Summer disco"],
    ["poppies", "The Poppies", "acoustic duo", "Roadside folk"],
    ["lavender", "Lady Lavender", "the voice of the night", "Soft electro"],
  ],
};

const ACTIVITIES: Record<Language, [time: string, name: string][][]> = {
  fr: [
    [["18h", "Ouverture"], ["19h", "Atelier couronnes de fleurs"], ["20h", "Pizzas"], ["22h", "Bar à cocktails"]],
    [["12h", "Burgers"], ["13h-16h", "Jeux en équipe"], ["18h", "Tournoi"], ["20h", "Grand dîner"], ["22h", "Soirée fleurie"], ["2h", "Soupe à l'oignon"]],
    [["12h", "Brunch"], ["13h-16h", "Balade"], ["18h", "Apéro"], ["19h", "Tacos"]],
  ],
  en: [
    [["6pm", "Doors open"], ["7pm", "Flower crown workshop"], ["8pm", "Pizzas"], ["10pm", "Cocktail bar"]],
    [["12pm", "Burgers"], ["1pm-4pm", "Team games"], ["6pm", "Tournament"], ["8pm", "Big dinner"], ["10pm", "Flower party"], ["2am", "Onion soup"]],
    [["12pm", "Brunch"], ["1pm-4pm", "Walk"], ["6pm", "Drinks"], ["7pm", "Tacos"]],
  ],
};

const DINNER_VOTES: Record<Language, { question: string; options: string[] }> = {
  fr: { question: "Qu'est-ce qu'on mange ce soir ?", options: ["Pizzas", "Tacos", "Burgers", "Salade"] },
  en: { question: "What shall we eat tonight?", options: ["Pizzas", "Tacos", "Burgers", "Salad"] },
};

const place = (address: string, lat: number, lng: number) => ({ address, lat, lng });

const MESSAGES: Record<
  Language,
  Record<
    | "welcome" | "seats" | "planning" | "emmaNote" | "hugoNote" | "bikeNote" | "bikeModel"
    | "tent1" | "tent2" | "van" | "room",
    string
  >
> = {
  fr: {
    welcome:
      "BIENVENUE À TOUS\n\nOn a hâte de vous voir ! À mettre dans le sac :\n🎒 Un duvet et un oreiller\n🔦 Une lampe de poche\n🌼 Votre plus belle tenue fleurie\n\nArrivée possible dès 17h.",
    seats: "Il reste des places dans la voiture d'Emma, au départ de la gare de Nantes. Faites-lui signe !",
    planning: "Le planning est en ligne. Une idée d'activité en plus ? Dites-le à Alix.",
    emmaNote: "Grand coffre : je peux prendre une tente en plus.",
    hugoNote: "Je conduis doucement et je chante fort.",
    bikeNote: "Balade tranquille le long du canal, qui vient avec moi ?",
    bikeModel: "Vélo pliant",
    tent1: "Le Palais Lavande",
    tent2: "La Guinguette",
    van: "Le Vandredi",
    room: "La chambre du haut",
  },
  en: {
    welcome:
      "WELCOME EVERYONE\n\nWe can't wait to see you! Things to pack:\n🎒 A sleeping bag and a pillow\n🔦 A torch\n🌼 Your best floral outfit\n\nYou can arrive from 5 pm.",
    seats: "There are seats left in Emma's car, leaving from Nantes station. Give her a shout!",
    planning: "The planning is online. Got an idea for one more activity? Tell Alix.",
    emmaNote: "Big boot: I can take an extra tent.",
    hugoNote: "I drive slowly and sing loudly.",
    bikeNote: "An easy ride along the canal, who is coming with me?",
    bikeModel: "Folding bike",
    tent1: "The Lavender Palace",
    tent2: "The Dance Hall",
    van: "Vanessa",
    room: "The upstairs room",
  },
};

export function exampleWeekend(
  now: Date,
  language: Language,
  moments: string[],
  startsAt: string
): DemoState {
  const beforeStart = (h: number) => new Date(Date.parse(startsAt) - h * 3_600_000).toISOString();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
  const text = MESSAGES[language];
  const dv = DINNER_VOTES[language];
  return {
    dinnerVote: {
      id: "dinner-vote-1",
      question: dv.question,
      options: dv.options.map((label, i) => ({ id: `opt-${i}`, label, position: i })),
      ballots: [
        { guestId: "alix", optionId: "opt-0" },
        { guestId: "chloe", optionId: "opt-0" },
        { guestId: "emma", optionId: "opt-1" },
        { guestId: "farid", optionId: "opt-1" },
        { guestId: "dorian", optionId: "opt-2" },
        { guestId: "hugo", optionId: "opt-0" },
        { guestId: "ines", optionId: "opt-3" },
      ],
    },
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
      {
        id: "car-chloe", driverId: "chloe", seats: 3, departsAt: beforeStart(5), note: "",
        from: place("Gare de Lyon, Paris", 48.8443, 2.3743),
        stops: [place("Gare d'Orléans", 47.9079, 1.9047)],
      },
      {
        id: "car-emma", driverId: "emma", seats: 4, departsAt: beforeStart(8), note: text.emmaNote,
        from: place("Gare de Nantes", 47.2172, -1.5417),
        stops: [place("Gare d'Angers Saint-Laud", 47.4645, -0.5567), place("Gare de Tours", 47.3898, 0.6936)],
      },
      {
        id: "car-hugo", driverId: "hugo", seats: 2, departsAt: beforeStart(6), note: text.hugoNote,
        from: place("Gare de Lyon-Part-Dieu", 45.7606, 4.8597),
        stops: [],
      },
    ],
    carPassengers: [
      { carId: "car-chloe", guestId: "alix" },
      { carId: "car-chloe", guestId: "dorian" },
      { carId: "car-chloe", guestId: "gaelle" },
      { carId: "car-emma", guestId: "farid" },
      { carId: "car-hugo", guestId: "ines" },
    ],
    bikes: [
      {
        id: "bike-jules", riderId: "jules", departsAt: beforeStart(10),
        from: place("Gare de Montluçon", 46.337, 2.6),
        model: text.bikeModel, note: text.bikeNote,
      },
    ],
    sleepingPlaces: [
      { id: "tent-chloe", hostId: "chloe", name: text.tent1, kind: "tent", capacity: 4 },
      { id: "tent-dorian", hostId: "dorian", name: text.tent2, kind: "tent", capacity: 3 },
      { id: "van-hugo", hostId: "hugo", name: text.van, kind: "van", capacity: 2 },
      { id: "room-alix", hostId: "alix", name: text.room, kind: "room", capacity: 3 },
    ],
    artists: ARTISTS[language].map(([id, name, alias, style], i) => ({
      id, name, alias, style, photo: `/artists/${id}.svg`, revealed: i < 3,
    })),
    ...exampleGames(now, language),
    sitePicture: examplePicture,
    pins: examplePins(language),
    planningVisible: true,
    activities: ACTIVITIES[language].flatMap((list, day) =>
      list.map(([time, name], i) => ({ id: `day-${day}-${i}`, day, time, name }))
    ),
    // Basile and Léon have no bed yet.
    sleepers: [
      ...["chloe", "gaelle", "ines"].map((guestId) => ({ placeId: "tent-chloe", guestId })),
      ...["dorian", "farid", "jules"].map((guestId) => ({ placeId: "tent-dorian", guestId })),
      ...["hugo", "katia"].map((guestId) => ({ placeId: "van-hugo", guestId })),
      ...["alix", "emma"].map((guestId) => ({ placeId: "room-alix", guestId })),
    ],
  };
}
