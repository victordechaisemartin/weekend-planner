export type Slot = { time: string; activity: string };
export type Schedule = { fri: Slot[]; sat: Slot[]; sun: Slot[] };

export const EXAMPLE_SCHEDULE: Schedule = {
  fri: [
    { time: "18h", activity: "Ouverture" },
    { time: "19h", activity: "Atelier couronnes" },
    { time: "20h", activity: "Pizzas" },
    { time: "22h", activity: "Bar à cocktails" },
  ],
  sat: [
    { time: "12h", activity: "Burgers" },
    { time: "13h-16h", activity: "Jeux en équipe" },
    { time: "18h", activity: "Tournoi" },
    { time: "20h", activity: "Grand dîner" },
    { time: "22h", activity: "Soirée fleurie" },
  ],
  sun: [
    { time: "12h", activity: "Brunch" },
    { time: "13h-16h", activity: "Balade" },
    { time: "18h", activity: "Apéro" },
    { time: "19h", activity: "Tacos" },
  ],
};
