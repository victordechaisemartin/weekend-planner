"use client";

import { useState } from "react";
import BingoAdmin from "@/components/features/scores/admin/BingoAdmin";
import PointsAdmin from "@/components/features/scores/admin/PointsAdmin";
import TeamsAdmin from "@/components/features/scores/admin/TeamsAdmin";
import TournamentAdmin from "@/components/features/scores/admin/TournamentAdmin";
import { Switch } from "@/components/ui/form";
import LoadFailed from "@/components/ui/LoadFailed";
import Tabs from "@/components/ui/Tabs";
import { useChanges } from "@/components/ui/useChanges";
import { data } from "@/lib/data";
import { useLive } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { weekend } from "@/weekend.config";

type Tab = "points" | "teams" | "tournament" | "bingo";

const TABS: { value: Tab; label: string }[] = [
  { value: "points", label: t.scores.tabs.points },
  { value: "teams", label: t.scores.tabs.teams },
  ...(weekend.tournament ? [{ value: "tournament" as const, label: weekend.tournament.title }] : []),
  ...(weekend.bingo ? [{ value: "bingo" as const, label: t.scores.bingo }] : []),
];

export default function AdminScoresPage() {
  const scores = useLive(data.scores.get, data.scores.subscribe);
  const tournament = useLive(data.tournament.get, data.tournament.subscribe);
  const bingo = useLive(data.bingo.list, data.bingo.subscribe);
  const [tab, setTab] = useState<Tab>("points");
  // Deleting a team also changes the tournament.
  const reload = () => Promise.all([scores.reload(), tournament.reload(), bingo.reload()]);
  const { toast, ...changes } = useChanges(reload);

  if (!scores.value || !tournament.value || !bingo.value) {
    return scores.failed || tournament.failed || bingo.failed ? (
      <LoadFailed onRetry={() => void reload()} />
    ) : (
      <div aria-hidden className="h-48 animate-pulse rounded-sticker border-3 border-ink/20 bg-sun/20" />
    );
  }

  const { visible, teams } = scores.value;
  return (
    <div className="space-y-6">
      <Switch
        label={t.scores.show}
        hint={visible ? t.scores.isShown : t.scores.isHidden}
        checked={visible}
        onChange={(next) => {
          if (changes.busy) return;
          void changes.run(() => data.scores.setVisible(next), next ? t.scores.shown : t.scores.hidden);
        }}
      />
      <Tabs tabs={TABS} value={tab} onChange={setTab} small />

      {tab === "points" && <PointsAdmin scores={scores.value} changes={changes} />}
      {tab === "teams" && <TeamsAdmin scores={scores.value} changes={changes} />}
      {tab === "tournament" && (
        <TournamentAdmin tournament={tournament.value} teams={teams} changes={changes} />
      )}
      {tab === "bingo" && <BingoAdmin squares={bingo.value} changes={changes} />}
      {toast}
    </div>
  );
}
