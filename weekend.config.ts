import { defineWeekend } from "./lib/weekend";

// ─────────────────────────────────────────────────────────────
//  Everything that makes this weekend yours starts here.
//  This file is public if your repository is public: keep private
//  addresses and guest names out of it.
// ─────────────────────────────────────────────────────────────

export const weekend = defineWeekend({
  // Language of the app: "fr" or "en"
  language: "fr",

  name: "Flower Weekend",
  emoji: "🌸",
  tagline: "Un week-end entre amis, au milieu des fleurs",

  // First moment of the event, with its UTC offset (+02:00 in summer in France).
  startsAt: "2027-06-18T19:00:00+02:00",
  timeZone: "Europe/Paris",
  days: 3,

  // When guests say whether they are there, in order. Day 0 is the first day.
  // Parts of the day: "morning", "midday", "evening".
  moments: [
    { day: 0, part: "evening" },
    { day: 1, part: "midday" },
    { day: 1, part: "evening" },
    { day: 2, part: "midday" },
    { day: 2, part: "evening" },
    { day: 3, part: "midday" },
  ],

  // Pages that people can use, besides the news and their profile. Remove the
  // ones you do not need. "cars" comes with the travel map, and "siteMap" is the
  // plan of the venue.
  pages: ["planning", "scores", "cars", "sleeping", "siteMap"],

  // Places to sleep that people can add: "tent", "van", "room", "other".
  // Only admins can add a "room".
  sleeping: ["tent", "van", "room", "other"],

  // Cards for DJs, bands, cooks, speakers... Admins can keep a name secret
  // until the day they choose. Delete this line if you have nobody on stage.
  lineup: { title: "Artistes", emoji: "🎧" },

  // Two parts of the Scores page. Delete a line to hide that part.
  // Pairs play in pools (1 to 8 of them), then in a knockout.
  tournament: { title: "Tournoi", emoji: "🏓", pools: 2 },
  bingo: true,

  place: {
    name: "Le Grand Pré",
    address: "Bourges, France",
    lat: 47.081,
    lng: 2.3988,
    // Added to departure addresses that do not name a country.
    country: "France",
  },

  dressCode: "Tenue fleurie exigée : fleurs, pétales, ambiance jardin",
});
