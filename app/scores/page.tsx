"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BingoCard from "@/components/features/scores/BingoCard";
import Ranking from "@/components/features/scores/Ranking";
import TournamentView from "@/components/features/scores/TournamentView";
import LoadFailed from "@/components/ui/LoadFailed";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";
import { data } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { weekend } from "@/weekend.config";

type Tab = "ranking" | "tournament" | "bingo";

const TABS: { value: Tab; label: string }[] = [
  { value: "ranking", label: `🏆 ${t.scores.ranking}` },
  ...(weekend.tournament
    ? [{ value: "tournament" as const, label: `${weekend.tournament.emoji} ${weekend.tournament.title}` }]
    : []),
  ...(weekend.bingo ? [{ value: "bingo" as const, label: `🎯 ${t.scores.bingo}` }] : []),
];

export default function ScoresPage() {
  const { isAdmin } = useSession();
  const scores = useLive(data.scores.get, data.scores.subscribe);
  const tournament = useLive(data.tournament.get, data.tournament.subscribe);
  const bingo = useLive(data.bingo.list, data.bingo.subscribe);
  const [tab, setTab] = useState<Tab>("ranking");

  const visible = scores.value?.visible;

  // When an admin opens the page, guests get what was hidden until then.
  const { reload: reloadTournament } = tournament;
  const { reload: reloadBingo } = bingo;
  useEffect(() => {
    if (!visible) return;
    void reloadTournament();
    void reloadBingo();
  }, [visible, reloadTournament, reloadBingo]);

  const shown = { ranking: scores, tournament, bingo }[tab];
  const failed = scores.value ? shown : scores;

  return (
    <div className="min-h-screen bg-blush">
      <PageHeader title={t.scores.title} subtitle={t.scores.subtitle} />

      {scores.value && !visible && !isAdmin ? (
        <p className="py-16 text-center text-sm text-ink/70">{t.scores.soon}</p>
      ) : (
        <div className="space-y-6 px-4 pb-10">
          {TABS.length > 1 && <Tabs tabs={TABS} value={tab} onChange={setTab} small={TABS.length > 2} />}
          {scores.value && !visible && (
            <p className="rounded-sticker border-3 border-ink bg-cream/20 px-4 py-3 text-sm text-ink">🔒 {t.scores.hiddenNote}</p>
          )}

          {scores.value === null || shown.value === null ? (
            failed.failed ? (
              <LoadFailed onRetry={failed.reload} />
            ) : (
              <div aria-hidden className="h-48 animate-pulse rounded-sticker border-3 border-ink/20 bg-sun/20" />
            )
          ) : (
            <>
              {tab === "ranking" && <Ranking scores={scores.value} />}
              {tab === "tournament" && tournament.value && (
                <TournamentView tournament={tournament.value} teams={scores.value.teams} />
              )}
              {tab === "bingo" &&
                bingo.value &&
                (bingo.value.length > 0 ? (
                  <BingoCard squares={bingo.value} />
                ) : (
                  <p className="py-14 text-center text-sm text-ink/70">{t.bingo.empty}</p>
                ))}
            </>
          )}

          {isAdmin && (
            <p className="text-center">
              <Link href="/admin/scores" className="text-sm text-ink underline underline-offset-2">
                {t.scores.manage}
              </Link>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
