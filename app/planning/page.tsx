"use client";

import { useState } from "react";
import Link from "next/link";
import LineupPoster from "@/components/features/lineup/LineupPoster";
import PosterHeader from "@/components/features/planning/PosterHeader";
import Schedule from "@/components/features/planning/Schedule";
import LoadFailed from "@/components/ui/LoadFailed";
import Tabs from "@/components/ui/Tabs";
import { data } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { weekend } from "@/weekend.config";

type Tab = "lineup" | "planning";

const hasPlanning = weekend.pages.includes("planning");

export default function PlanningPage() {
  const { isAdmin } = useSession();
  const planning = useLive(data.planning.get, data.planning.subscribe);
  const lineup = useLive(data.lineup.list, data.lineup.subscribe);
  const [tab, setTab] = useState<Tab>(weekend.lineup ? "lineup" : "planning");

  const canSeePlanning = isAdmin || planning.value?.visible === true;
  const shown = tab === "lineup" ? lineup : planning;

  return (
    <div className="min-h-screen bg-blush pb-10">
      <PosterHeader />

      {weekend.lineup && hasPlanning && (
        <div className="px-4 py-3">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "lineup", label: `${weekend.lineup.emoji} ${weekend.lineup.title}` },
              { value: "planning", label: `📅 ${t.planning.title}` },
            ]}
          />
        </div>
      )}

      {shown.value === null &&
        (shown.failed ? (
          <LoadFailed onRetry={shown.reload} />
        ) : (
          <div aria-hidden className="mx-4 h-64 animate-pulse rounded-3xl bg-ink/10" />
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
                <p className="mb-4 rounded-sticker border-3 border-ink bg-cream/20 px-4 py-3 text-sm text-ink">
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

function Nothing({ children }: { children: React.ReactNode }) {
  return <p className="py-14 text-center text-sm text-ink/70">{children}</p>;
}

function ManageLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <p className="pt-6 text-center">
      <Link href={href} className="text-sm text-ink underline underline-offset-2">
        {children}
      </Link>
    </p>
  );
}
