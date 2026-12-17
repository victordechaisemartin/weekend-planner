/** The colours a team can have, as the database knows them. Dark text stays readable on "bg". */
export const TEAM_COLORS = {
  red: { bg: "#FEE2E2", text: "#991B1B", border: "#F08A8A" },
  pink: { bg: "#FCE7F3", text: "#9D174D", border: "#F08CC0" },
  orange: { bg: "#FFEDD5", text: "#9A3412", border: "#FBA55C" },
  yellow: { bg: "#FEF9C3", text: "#854D0E", border: "#EBC83C" },
  green: { bg: "#DCFCE7", text: "#166534", border: "#6BCB8B" },
  blue: { bg: "#DBEAFE", text: "#1E40AF", border: "#82AEF5" },
  purple: { bg: "#F3E8FF", text: "#6B21A8", border: "#BF93F0" },
  white: { bg: "#FFFFFF", text: "#374151", border: "#B8BEC8" },
} as const;

export type TeamColor = keyof typeof TEAM_COLORS;
export const TEAM_COLOR_NAMES = Object.keys(TEAM_COLORS) as TeamColor[];
