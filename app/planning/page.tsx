"use client";

import { useState } from "react";
import Link from "next/link";
import LineupPoster from "@/components/features/lineup/LineupPoster";
import PosterHeader from "@/components/features/planning/PosterHeader";
import Schedule from "@/components/features/planning/Schedule";
import LoadFailed from "@/components/ui/LoadFailed";
import { data } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { weekend } from "@/weekend.config";

type Tab = "lineup" | "planning";

export default function PlanningPage() {
  const { isAdmin } = useSession();
  const planning = useLive(data.planning.get, data.planning.subscribe);
  const lineup = useLive(data.lineup.list, data.lineup.subscribe);
  const [tab, setTab] = useState<Tab>(weekend.lineup ? "lineup" : "planning");

  const canSeePlanning = isAdmin || planning.value?.visible === true;
  const shown = tab === "lineup" ? lineup : planning;

  return (
    <div className="min-h-screen bg-cream pb-10">
      <PosterHeader />

      {weekend.lineup && (
        <div className="flex gap-2 px-4 py-3">
          <TabButton on={tab === "lineup"} onClick={() => setTab("lineup")}>
            {weekend.lineup.emoji} {weekend.lineup.title}
          </TabButton>
          <TabButton on={tab === "planning"} onClick={() => setTab("planning")}>
            📅 {t.planning.title}
          </TabButton>
        </div>
      )}

      {shown.value === null &&
        (shown.failed ? (
          <LoadFailed onRetry={shown.reload} />
        ) : (
          <div aria-hidden className="mx-4 h-64 animate-pulse rounded-3xl bg-pink/20" />
        ))}

      {tab === "lineup" && lineup.value && (
        <>
          {lineup.value.length > 0 ? (
            <LineupPoster artists={lineup.value} />
          ) : (
            <Nothing>{t.lineup.empty}</Nothing>
          )}
          {isAdmin && <ManageLink href="/admin/lineup">{t.lineup.manage}</ManageLink>}
        </>
      )}

      {tab === "planning" && planning.value && (
        <div className="px-4 pt-2">
          {!canSeePlanning ? (
            <Nothing>{t.planning.soon}</Nothing>
          ) : (
            <>
              {!planning.value.visible && (
                <p className="mb-4 rounded-2xl bg-lavender/40 px-4 py-3 text-sm text-charcoal">
                  🔒 {t.planning.hiddenNote}
                </p>
              )}
              {planning.value.activities.length > 0 ? (
                <Schedule activities={planning.value.activities} />
              ) : (
                <Nothing>{t.planning.empty}</Nothing>
              )}
            </>
          )}
          {isAdmin && <ManageLink href="/admin/planning">{t.planning.manage}</ManageLink>}
        </div>
      )}
    </div>
  );
}

function TabButton({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "min-w-0 flex-1 rounded-full border px-3 py-2.5 text-sm font-semibold text-charcoal transition-colors",
        on ? "border-pink bg-pink" : "border-charcoal/30 hover:bg-pink/10"
      )}
    >
      {children}
    </button>
  );
}

function Nothing({ children }: { children: React.ReactNode }) {
  return <p className="py-14 text-center text-sm text-charcoal/70">{children}</p>;
}

function ManageLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <p className="pt-6 text-center">
      <Link href={href} className="text-sm text-charcoal underline underline-offset-2">
        {children}
      </Link>
    </p>
  );
}
