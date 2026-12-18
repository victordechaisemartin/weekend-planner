import type { Team } from "@/lib/data";
import { TEAM_COLORS } from "@/lib/teams";

/** A name on the colour of its team */
export default function TeamChip({ team, children }: { team?: Team; children: React.ReactNode }) {
  const { bg, text, border } = TEAM_COLORS[team?.color ?? "white"];
  return (
    <span
      style={{ background: bg, color: text, borderColor: border }}
      className="inline-block max-w-full break-words rounded-full border-3 border-ink px-2.5 py-0.5 text-xs font-semibold"
    >
      {children}
    </span>
  );
}
