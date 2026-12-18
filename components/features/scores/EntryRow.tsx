import type { ReactNode } from "react";
import type { Category, Entry, Team } from "@/lib/data";
import { t, timeAgo } from "@/lib/i18n";
import { TEAM_COLORS } from "@/lib/teams";

/** "+5 pts", "−2 pts" */
export const signed = (points: number) =>
  `${points > 0 ? "+" : "−"}${t.scores.points(Math.abs(points))}`;

/** One line of the points history */
export default function EntryRow({
  entry,
  team,
  category,
  action,
  children,
}: {
  entry: Entry;
  team?: Team;
  category?: Category;
  /** A button for admins */
  action?: ReactNode;
  /** Something to show under the line */
  children?: ReactNode;
}) {
  const { bg, text, border } = TEAM_COLORS[team?.color ?? "white"];
  return (
    <li
      style={{ borderLeftColor: border }}
      className="space-y-3 border-b-2 border-l-4 border-b-ink/10 px-4 py-3 last:border-b-0"
    >
      <div className="flex items-start gap-3">
        <span aria-hidden className="text-xl leading-tight">
          {team?.emoji}
        </span>
        <div className="min-w-0 flex-1 break-words">
          <p className="text-sm font-bold text-ink">
            {team?.name}{" "}
            <span
              style={{ background: bg, color: text }}
              className="ml-1 whitespace-nowrap rounded-full border-3 border-ink px-2 py-0.5 font-display text-xs tabular-nums"
            >
              {signed(entry.points)}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-ink/70">
            {category?.emoji} {category?.label}
            {entry.description && ` · ${entry.description}`}
          </p>
        </div>
        <span className="shrink-0 pt-0.5 text-xs text-ink/70">{timeAgo(entry.createdAt)}</span>
        {action}
      </div>
      {children}
    </li>
  );
}
