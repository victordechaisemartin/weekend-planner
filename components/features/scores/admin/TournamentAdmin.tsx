"use client";

import { useState } from "react";
import ConfirmPanel from "@/components/ui/ConfirmPanel";
import ManageButtons from "@/components/ui/ManageButtons";
import PastelButton from "@/components/ui/PastelButton";
import type { useChanges } from "@/components/ui/useChanges";
import { data, type Match, type Pair, type Team, type Tournament } from "@/lib/data";
import { t } from "@/lib/i18n";
import { poolNames } from "@/lib/tournament";
import { weekend } from "@/weekend.config";
import TeamChip from "../TeamChip";
import { MatchForm, PairForm } from "./TournamentForms";

type Changes = Pick<ReturnType<typeof useChanges>, "busy" | "run" | "save">;

export default function TournamentAdmin({
  tournament,
  teams,
  changes,
}: {
  tournament: Tournament;
  teams: Team[];
  changes: Changes;
}) {
  const { pairs, matches } = tournament;
  const { busy, run, save } = changes;
  const [pair, setPair] = useState<Pair | "new" | null>(null);
  const [match, setMatch] = useState<Match | "new" | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const closePair = () => setPair(null);
  const closeMatch = () => setMatch(null);

  const pools = [...poolNames(weekend.tournament?.pools ?? 1, pairs), null];
  const nameOf = (id: string) => pairs.find((p) => p.id === id)?.name ?? "";
  const card = "space-y-3 rounded-2xl bg-white px-4 py-3 shadow-sm";

  const pairList = (
    <section className="space-y-3">
      <h2 className="px-1 font-bold text-charcoal">{t.tournament.pairs}</h2>
      {pools.map((pool) => {
        const inside = pairs.filter((p) => p.pool === pool);
        return (
          inside.length > 0 && (
            <div key={pool ?? "none"} className="space-y-2">
              <h3 className="px-1 text-sm font-semibold text-charcoal/80">
                {pool ? t.tournament.pool(pool) : t.tournament.noPool}
              </h3>
              <ul className="space-y-2">
                {inside.map((p) => {
                  const team = teams.find((x) => x.id === p.teamId);
                  const played = matches.filter((m) => m.pair1Id === p.id || m.pair2Id === p.id);
                  return (
                    <li key={p.id} className={card}>
                      <div className="flex items-center gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="break-words text-sm font-bold text-charcoal">{p.name}</p>
                          <TeamChip team={team}>
                            {team?.emoji} {team?.name}
                          </TeamChip>
                        </div>
                        <ManageButtons
                          edit={t.tournament.editPair(p.name)}
                          remove={t.tournament.removePair(p.name)}
                          onEdit={() => setPair(p)}
                          onRemove={() => setRemoving(p.id)}
                        />
                      </div>
                      {removing === p.id && (
                        <ConfirmPanel
                          question={t.tournament.confirmRemovePair(p.name, played.length)}
                          yes={t.scores.confirmDelete}
                          busy={busy}
                          onYes={() => run(() => data.tournament.removePair(p.id), t.tournament.pairRemoved)}
                          onCancel={() => setRemoving(null)}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )
        );
      })}
      {teams.length > 0 ? (
        <PastelButton fullWidth variant="lavender" onClick={() => setPair("new")}>
          {t.tournament.addPair}
        </PastelButton>
      ) : (
        <p className="px-1 text-sm text-charcoal/80">{t.tournament.needTeams}</p>
      )}
    </section>
  );

  const matchList = (
    <section className="space-y-3">
      <h2 className="px-1 font-bold text-charcoal">{t.tournament.results}</h2>
      {pairs.length > 1 ? (
        <PastelButton fullWidth onClick={() => setMatch("new")} className="text-charcoal">
          {t.tournament.addMatch}
        </PastelButton>
      ) : (
        <p className="px-1 text-sm text-charcoal/80">{t.tournament.needPairs}</p>
      )}
      {pairs.length > 1 && matches.length === 0 && (
        <p className="px-1 text-sm text-charcoal/70">{t.tournament.noMatches}</p>
      )}
      <ul className="space-y-2">
        {[...matches].reverse().map((m) => {
          const names = `${nameOf(m.pair1Id)} – ${nameOf(m.pair2Id)}`;
          const pool = pairs.find((p) => p.id === m.pair1Id)?.pool;
          return (
            <li key={m.id} className={card}>
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1 break-words text-sm text-charcoal">
                  <p className="font-semibold">
                    {nameOf(m.pair1Id)}{" "}
                    <span className="whitespace-nowrap font-black tabular-nums text-berry">
                      {m.completed ? `${m.score1} : ${m.score2}` : "–"}
                    </span>{" "}
                    {nameOf(m.pair2Id)}
                  </p>
                  <p className="text-xs text-charcoal/70">
                    {m.round === "pool" && pool ? t.tournament.pool(pool) : t.tournament.oneRound[m.round]}
                    {!m.completed && ` · ${t.tournament.upcoming}`}
                  </p>
                </div>
                <ManageButtons
                  edit={t.tournament.editMatch(names)}
                  remove={t.tournament.removeMatch(names)}
                  onEdit={() => setMatch(m)}
                  onRemove={() => setRemoving(m.id)}
                />
              </div>
              {removing === m.id && (
                <ConfirmPanel
                  question={t.tournament.confirmRemoveMatch(names)}
                  yes={t.scores.confirmDelete}
                  busy={busy}
                  onYes={() => run(() => data.tournament.removeMatch(m.id), t.tournament.matchRemoved)}
                  onCancel={() => setRemoving(null)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="space-y-8">
      {/* Once there are pairs, matches are what admins add all day. */}
      {pairs.length > 1 ? (
        <>
          {matchList}
          {pairList}
        </>
      ) : (
        <>
          {pairList}
          {matchList}
        </>
      )}

      {pair && (
        <PairForm
          item={pair === "new" ? undefined : pair}
          teams={teams}
          pairs={pairs}
          onClose={closePair}
          onSave={(draft) =>
            pair === "new"
              ? save(() => data.tournament.addPair(draft), t.tournament.pairAdded, closePair)
              : save(() => data.tournament.updatePair(pair.id, draft), t.tournament.pairUpdated, closePair)
          }
        />
      )}
      {match && (
        <MatchForm
          item={match === "new" ? undefined : match}
          pairs={pairs}
          onClose={closeMatch}
          onSave={(draft) =>
            match === "new"
              ? save(() => data.tournament.addMatch(draft), t.tournament.matchAdded, closeMatch)
              : save(() => data.tournament.updateMatch(match.id, draft), t.tournament.matchUpdated, closeMatch)
          }
        />
      )}
    </div>
  );
}
