import type { BingoSquare, Difficulty } from "@/lib/data/games";
import type { Language } from "@/lib/weekend";

// 25 squares, read left to right and top to bottom. Admins can also start
// their own card from this one.
const SQUARES: [difficulty: Difficulty, fr: string, en: string][] = [
  ["medium", "Faire une couronne de fleurs", "Make a flower crown"],
  ["medium", "Créer un totem d'équipe", "Build a team totem"],
  ["medium", "Dessiner le drapeau de l'équipe", "Draw the team flag"],
  ["hard", "Trouver 15 fleurs différentes", "Find 15 different flowers"],
  ["hard", "Construire une tour de 20 gobelets", "Build a tower of 20 cups"],
  ["hardcore", "Gagner la finale du tournoi", "Win the tournament final"],
  ["hard", "Plongeon synchronisé de toute l'équipe", "Synchronised dive, whole team"],
  ["hard", "Inventer une chorégraphie", "Invent a dance routine"],
  ["easy", "Offrir un bouquet à quelqu'un", "Give someone a bouquet"],
  ["easy", "Imiter un animal de la forêt", "Imitate a forest animal"],
  ["easy", "Selfie avec un animal", "Selfie with an animal"],
  ["medium", "Apprendre un mot dans 5 langues", "Learn a word in 5 languages"],
  ["easy", "Case bonus", "Free square"],
  ["easy", "Photo d'équipe fleurie", "Flowery team photo"],
  ["medium", "Cuisiner pour une autre équipe", "Cook for another team"],
  ["easy", "Gagner à pierre-feuille-ciseaux", "Win at rock paper scissors"],
  ["medium", "Cacher une fleur dans 3 chaussures", "Hide a flower in 3 shoes"],
  ["medium", "Trouver 7 cabanes à oiseaux", "Find 7 bird houses"],
  ["hard", "Rejouer une scène de film", "Act out a film scene"],
  ["easy", "Se peindre une fleur sur la joue", "Paint a flower on your cheek"],
  ["medium", "Repérer 10 animaux différents", "Spot 10 different animals"],
  ["hardcore", "Voir le lever du soleil", "Watch the sunrise"],
  ["easy", "Chanter un jingle de pub", "Sing an advert jingle"],
  ["medium", "Finir la course en sac", "Finish the sack race"],
  ["hardcore", "Retrouver l'objet mystère", "Find the mystery object"],
];

export function exampleBingo(language: Language): BingoSquare[] {
  return SQUARES.map(([difficulty, fr, en], position) => ({
    position,
    difficulty,
    label: { fr, en }[language],
    isBonus: position === 12,
  }));
}
