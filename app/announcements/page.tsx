"use client";

import Link from "next/link";
import AnnouncementCard from "@/components/features/announcements/AnnouncementCard";
import CountdownBanner from "@/components/features/announcements/CountdownBanner";
import FlowerDivider from "@/components/ui/FlowerDivider";
import LoadFailed from "@/components/ui/LoadFailed";
import PageHeader from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { data, type ReactionEmoji } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { explain, t } from "@/lib/i18n";
import { isOn } from "@/lib/routes";

export default function AnnouncementsPage() {
  const { isAdmin } = useSession();
  const news = useLive(data.news.list, data.news.subscribe);
  const counts = useLive(data.news.counts, data.news.subscribe);
  const { toast, show } = useToast();

  async function react(id: string, emoji: ReactionEmoji, on: boolean) {
    try {
      await data.news.react(id, emoji, on);
    } catch (error) {
      show(explain(error));
    }
    await news.reload();
  }

  const pinned = news.value?.filter((a) => a.pinned) ?? [];
  const feed = news.value?.filter((a) => !a.pinned) ?? [];

  return (
    <div className="min-h-screen bg-cream">
      {toast}
      <PageHeader title={t.news.title} />

      <div className="px-4 pb-10 space-y-4">
        {isAdmin && (
          <Link
            href="/admin/announcements"
            className="block rounded-full bg-lavender px-4 py-2.5 text-center text-sm font-semibold text-charcoal"
          >
            ⚙️ {t.news.manage}
          </Link>
        )}

        <CountdownBanner />

        <div className="flex gap-3">
          <Stat value={counts.value?.guests} label={t.news.guests} />
          {isOn("/cars") && (
            <Stat
              value={counts.value?.cars}
              label={t.news.cars}
              detail={counts.value && `(${t.news.freeSeats(counts.value.freeSeats)})`}
            />
          )}
        </div>

        {news.value === null && !news.failed && (
          <div className="space-y-4" aria-hidden>
            {[0, 1].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-3xl bg-pink/20" />
            ))}
          </div>
        )}
        {news.value === null && news.failed && <LoadFailed onRetry={news.reload} />}

        {pinned.map((a) => (
          <AnnouncementCard
            key={a.id}
            announcement={a}
            variant="pinned"
            onReact={(emoji, on) => react(a.id, emoji, on)}
          />
        ))}

        {pinned.length > 0 && feed.length > 0 && <FlowerDivider className="my-2" />}

        {feed.map((a, i) => (
          <AnnouncementCard
            key={a.id}
            announcement={a}
            variant={i % 2 === 0 ? "lavender" : "mint"}
            onReact={(emoji, on) => react(a.id, emoji, on)}
          />
        ))}

        {news.value?.length === 0 && (
          <p className="py-16 text-center text-sm text-charcoal/60">{t.news.empty}</p>
        )}
      </div>
    </div>
  );
}

function Stat({
  value,
  label,
  detail,
}: {
  value: number | undefined;
  label: string;
  detail?: string | null;
}) {
  return (
    <div className="flex-1 bg-white rounded-3xl p-4 text-center shadow-sm">
      <p className="text-3xl font-black text-charcoal tabular-nums">{value ?? "—"}</p>
      {detail && (
        <p className="text-[11px] font-semibold text-charcoal/60 leading-none mt-0.5">{detail}</p>
      )}
      <p className="text-[10px] font-extrabold uppercase tracking-widest text-charcoal/60 mt-1">
        {label}
      </p>
    </div>
  );
}
