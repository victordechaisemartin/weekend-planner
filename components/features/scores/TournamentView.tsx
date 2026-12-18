"use client";

import { useState } from "react";
import Tabs from "@/components/ui/Tabs";
import { ROUNDS, type Match, type Pair, type Team, type Tournament } from "@/lib/data";
import { t } from "@/lib/i18n";
import { TEAM_COLORS } from "@/lib/teams";
import { poolMatches, poolNames, standings, winnerId } from "@/lib/tournament";
import { cn } from "@/lib/utils";
import { weekend } from "@/weekend.config";
import TeamChip from "./TeamChip";

const KNOCKOUT = ROUNDS.filter((round) => round !== "pool");

/** Pools, knockout and the pairs of each team */
export default function TournamentView({ tournament, teams }: { tournament: Tournament; teams: Team[] }) {
  const { pairs, matches } = tournament;
  const pools = poolNames(weekend.tournament?.pools ?? 1, pairs);
  const [chosen, setChosen] = useState(pools[0]);
  const pool = pools.includes(chosen) ? chosen : pools[0];

  if (pairs.length === 0) {
    return <p className="py-14 text-center text-sm text-ink/70">{t.tournament.empty}</p>;
  }

  const teamOf = (pair?: Pair) => teams.find((team) => team.id === pair?.teamId);
  const pairOf = (id: string) => pairs.find((pair) => pair.id === id);
  const knockout = matches.filter((m) => m.round !== "pool");
  const final = matches.find((m) => m.round === "final" && m.completed);
  const champion = final && pairOf(winnerId(final) ?? "");

  return (
    <div className="space-y-8">
      {champion && (
        <p className="break-words rounded-sticker border-3 border-ink bg-sun px-5 py-4 text-center font-bold text-ink shadow-sticker">
          🏆 {t.tournament.winner(champion.name)}
        </p>
      )}

      {pairs.some((p) => p.pool) && (
        <section className="space-y-4">
          <h2 className="px-1 font-bold text-ink">{t.tournament.pools}</h2>
          {pools.length > 1 && (
            <Tabs
              small
              value={pool}
              onChange={setChosen}
              tabs={pools.map((name) => ({
                value: name,
                // With many pools, only the letter fits.
                label: pools.length > 4 ? name : t.tournament.pool(name),
              }))}
            />
          )}
          <Pool
            pool={pool}
            pairs={pairs}
            matches={poolMatches(pool, pairs, matches)}
            teamOf={teamOf}
          />
        </section>
      )}

      {knockout.length > 0 && (
        <section className="space-y-4">
          <h2 className="px-1 font-bold text-ink">{t.tournament.knockout}</h2>
          {KNOCKOUT.map((round) => {
            const games = knockout.filter((m) => m.round === round);
            return (
              games.length > 0 && (
                <div key={round} className="space-y-2">
                  <h3 className="px-1 text-sm font-semibold text-ink/80">{t.tournament.rounds[round]}</h3>
                  <ul className={cn("grid items-start gap-3", games.length > 1 && "grid-cols-2")}>
                    {games.map((m) => (
                      <KnockoutMatch key={m.id} match={m} pairOf={pairOf} teamOf={teamOf} />
                    ))}
                  </ul>
                </div>
              )
            );
          })}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="px-1 font-bold text-ink">{t.tournament.pairs}</h2>
        {teams
          .filter((team) => pairs.some((p) => p.teamId === team.id))
          .map((team) => (
            <div key={team.id} className="space-y-1.5">
              <h3 className="px-1 text-sm font-semibold text-ink/80">
                {team.emoji} {team.name}
              </h3>
              <ul className="flex flex-wrap gap-2">
                {pairs
                  .filter((p) => p.teamId === team.id)
                  .map((p) => (
                    <li key={p.id} className="max-w-full">
                      <TeamChip team={team}>
                        {p.name}
                        {p.pool && ` · ${t.tournament.pool(p.pool)}`}
                      </TeamChip>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
      </section>
    </div>
  );
}

function Pool({
  pool,
  pairs,
  matches,
  teamOf,
}: {
  pool: string;
  pairs: Pair[];
  matches: Match[];
  teamOf: (pair?: Pair) => Team | undefined;
}) {
  const table = standings(pool, pairs, matches);
  if (table.length === 0) {
    return <p className="py-6 text-center text-sm text-ink/70">{t.tournament.emptyPool}</p>;
  }
  const withDraws = table.some((s) => s.draws > 0);
  const pairOf = (id: string) => pairs.find((pair) => pair.id === id);
  const { short } = t.tournament;
  const number = "px-1 py-2.5 text-center tabular-nums";

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-sticker border-3 border-ink bg-white shadow-sticker">
        <table className="w-full table-fixed text-sm text-ink">
          <thead className="bg-ink/5 text-xs">
            <tr>
              <th scope="col" className="px-4 py-2 text-left">
                {t.tournament.pair}
              </th>
              <Heading name={t.tournament.won} short={short.won} />
              {withDraws && <Heading name={t.tournament.drawn} short={short.drawn} />}
              <Heading name={t.tournament.lost} short={short.lost} />
              <Heading name={t.tournament.difference} short={short.difference} />
            </tr>
          </thead>
          <tbody>
            {table.map((s) => (
              <tr key={s.pair.id} className="border-t border-ink/10">
                <th
                  scope="row"
                  style={{ color: TEAM_COLORS[teamOf(s.pair)?.color ?? "white"].text }}
                  className="break-words px-4 py-2.5 text-left font-semibold"
                >
                  {s.pair.name}
                </th>
                <td className={cn(number, "font-black")}>{s.wins}</td>
                {withDraws && <td className={number}>{s.draws}</td>}
                <td className={number}>{s.losses}</td>
                <td className={number}>
                  {s.difference > 0 ? "+" : s.difference < 0 ? "−" : ""}
                  {Math.abs(s.difference)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {matches.length > 0 && (
        <ul aria-label={t.tournament.results} className="space-y-2">
          {matches.map((m) => (
            <li key={m.id} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-sticker border-3 border-ink bg-white px-3 py-2 shadow-sticker">
              <span className="min-w-0 text-right">
                <TeamChip team={teamOf(pairOf(m.pair1Id))}>{pairOf(m.pair1Id)?.name}</TeamChip>
              </span>
              <span className="whitespace-nowrap text-center text-sm font-black tabular-nums text-ink">
                {m.completed ? `${m.score1} : ${m.score2}` : <span className="text-xs font-semibold">{t.tournament.upcoming}</span>}
              </span>
              <span className="min-w-0">
                <TeamChip team={teamOf(pairOf(m.pair2Id))}>{pairOf(m.pair2Id)?.name}</TeamChip>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Heading({ name, short }: { name: string; short: string }) {
  return (
    <th scope="col" className="w-11 px-1 py-2 text-center">
      <span aria-hidden>{short}</span>
      <span className="sr-only">{name}</span>
    </th>
  );
}

function KnockoutMatch({
  match,
  pairOf,
  teamOf,
}: {
  match: Match;
  pairOf: (id: string) => Pair | undefined;
  teamOf: (pair?: Pair) => Team | undefined;
}) {
  const winner = winnerId(match);
  const sides = [
    { id: match.pair1Id, score: match.score1 },
    { id: match.pair2Id, score: match.score2 },
  ];
  return (
    <li className="relative overflow-hidden rounded-sticker border-3 border-ink bg-white text-sm text-ink shadow-sticker">
      {sides.map(({ id, score }) => {
        const pair = pairOf(id);
        const { bg, text } = TEAM_COLORS[teamOf(pair)?.color ?? "white"];
        return (
          <div
            key={id}
            style={id === winner ? { background: bg, color: text } : undefined}
            className={cn(
              "flex items-center justify-between gap-2 border-b border-ink/10 px-3 py-2.5",
              id === winner && "font-bold"
            )}
          >
            <span className="min-w-0 break-words">{pair?.name}</span>
            {match.completed && <span className="font-black tabular-nums">{score}</span>}
          </div>
        );
      })}
      {!match.completed && (
        <p className="bg-sun/30 py-1 text-center text-xs text-ink/70">{t.tournament.upcoming}</p>
      )}
    </li>
  );
}
