import type { Scores } from "@/lib/data";
import { t } from "@/lib/i18n";
import { ranking, type Ranked } from "@/lib/scores";
import { TEAM_COLORS } from "@/lib/teams";
import { TrophyIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import EntryRow from "./EntryRow";

const PODIUM_BG = ["bg-sun", "bg-white", "bg-blush"];
const HEIGHTS = ["min-h-36", "min-h-28", "min-h-24"];

/** Podium, other teams and history */
export default function Ranking({ scores }: { scores: Scores }) {
  const { teams, categories, entries } = scores;
  if (teams.length === 0) {
    return <p className="py-14 text-center text-sm text-ink/70">{t.scores.noTeams}</p>;
  }

  const ranked = ranking(teams, entries);
  // With no points yet, everyone would be first.
  const podium = entries.length > 0 ? ranked.slice(0, 3) : [];
  const others = ranked.slice(podium.length);

  return (
    <div className="space-y-6">
      {podium.length > 0 ? (
        // Read from first to third, but drawn with the first in the middle.
        <ol className="flex items-end justify-center gap-3 pt-2">
          {podium.map((r, i) => (
            <PodiumStep key={r.team.id} ranked={r} place={i} />
          ))}
        </ol>
      ) : (
        <p className="text-center text-sm text-ink/70">{t.scores.noPoints}</p>
      )}

      {others.length > 0 && (
        <ol className="overflow-hidden rounded-sticker border-3 border-ink bg-white shadow-sticker">
          {others.map(({ team, total, rank }) => {
            const { bg, border } = TEAM_COLORS[team.color];
            return (
              <li key={team.id} className="flex items-center gap-3 border-b-2 border-ink/10 px-4 py-3 last:border-0">
                {entries.length > 0 && (
                  <span className="w-5 text-center text-sm font-black tabular-nums text-ink/70">{rank}</span>
                )}
                <span
                  aria-hidden
                  style={{ background: bg, borderColor: border }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-3 border-ink"
                >
                  {team.emoji}
                </span>
                <span className="min-w-0 flex-1 break-words text-sm font-semibold text-ink">{team.name}</span>
                <span className="font-display text-lg tabular-nums text-ink">{t.scores.points(total)}</span>
              </li>
            );
          })}
        </ol>
      )}

      {entries.length > 0 && (
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 px-1 font-bold text-ink">
            <TrophyIcon size={18} />
            {t.scores.history}
          </h2>
          <ul className="overflow-hidden rounded-sticker border-3 border-ink bg-white shadow-sticker">
            {entries.map((entry) => (
              <EntryRow
                key={entry.id}
                entry={entry}
                team={teams.find((x) => x.id === entry.teamId)}
                category={categories.find((x) => x.id === entry.categoryId)}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function PodiumStep({ ranked: { team, total, rank }, place }: { ranked: Ranked; place: number }) {
  return (
    <li
      className={cn(
        "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-sticker border-3 border-ink px-2 py-3 text-center shadow-sticker",
        PODIUM_BG[place],
        HEIGHTS[place],
        // The first stands between the second and the third.
        place === 1 && "-order-1"
      )}
    >
      <span role="img" aria-label={t.scores.rank(rank)} className={cn("font-display leading-none text-ink", place === 0 ? "text-4xl" : "text-3xl")}>
        {rank}
      </span>
      <span aria-hidden className="text-2xl leading-none">
        {team.emoji}
      </span>
      <span lang={t.lang} className="max-w-full hyphens-auto break-words text-xs font-bold leading-tight text-ink">{team.name}</span>
      <span className="font-display text-lg leading-tight tabular-nums text-ink">{t.scores.points(total)}</span>
    </li>
  );
}
