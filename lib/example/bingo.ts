export type Difficulty = "facile" | "moyen" | "difficile" | "hardcore";
export type BingoCell = { label: string; difficulty: Difficulty; center?: boolean };

// 25 squares, read left to right and top to bottom.
export const EXAMPLE_BINGO: BingoCell[] = [
  { label: "Faire une couronne de fleurs", difficulty: "moyen" },
  { label: "Créer un totem d'équipe", difficulty: "moyen" },
  { label: "Dessiner le drapeau de l'équipe", difficulty: "moyen" },
  { label: "Trouver 15 fleurs différentes", difficulty: "difficile" },
  { label: "Construire une tour de 20 gobelets", difficulty: "difficile" },
  { label: "Gagner la finale du tournoi", difficulty: "hardcore" },
  { label: "Plongeon synchronisé de toute l'équipe", difficulty: "difficile" },
  { label: "Inventer une chorégraphie", difficulty: "difficile" },
  { label: "Offrir un bouquet à quelqu'un", difficulty: "facile" },
  { label: "Imiter un animal de la forêt", difficulty: "facile" },
  { label: "Selfie avec un animal", difficulty: "facile" },
  { label: "Apprendre un mot dans 5 langues", difficulty: "moyen" },
  { label: "Case bonus", difficulty: "facile", center: true },
  { label: "Photo d'équipe fleurie", difficulty: "facile" },
  { label: "Cuisiner pour une autre équipe", difficulty: "moyen" },
  { label: "Gagner à pierre-feuille-ciseaux", difficulty: "facile" },
  { label: "Cacher une fleur dans 3 chaussures", difficulty: "moyen" },
  { label: "Trouver 7 cabanes à oiseaux", difficulty: "moyen" },
  { label: "Rejouer une scène de film", difficulty: "difficile" },
  { label: "Se peindre une fleur sur la joue", difficulty: "facile" },
  { label: "Repérer 10 animaux différents", difficulty: "moyen" },
  { label: "Voir le lever du soleil", difficulty: "hardcore" },
  { label: "Chanter un jingle de pub", difficulty: "facile" },
  { label: "Finir la course en sac", difficulty: "moyen" },
  { label: "Retrouver l'objet mystère", difficulty: "hardcore" },
];
