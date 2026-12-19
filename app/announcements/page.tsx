"use client";

import Link from "next/link";
import AnnouncementCard from "@/components/features/announcements/AnnouncementCard";
import CountdownBanner from "@/components/features/announcements/CountdownBanner";
import DinnerVoteCard from "@/components/features/announcements/DinnerVoteCard";
import Divider from "@/components/ui/Divider";
import LoadFailed from "@/components/ui/LoadFailed";
import PageHeader from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import Starburst from "@/components/ui/Starburst";
import Kicker from "@/components/ui/Kicker";
import Reveal from "@/components/ui/Reveal";
import { data, type ReactionEmoji } from "@/lib/data";
import { useLive, useSession } from "@/lib/data/hooks";
import { explain, t } from "@/lib/i18n";
import { isOn } from "@/lib/routes";
import { weekend } from "@/weekend.config";

export default function AnnouncementsPage() {
  const { isAdmin } = useSession();
  const news = useLive(data.news.list, data.news.subscribe);
  const counts = useLive(data.news.counts, data.news.subscribe);
  const dinnerVote = useLive(data.dinnerVote.get, data.dinnerVote.subscribe);
  const { toast, show } = useToast();

  async function castVote(optionId: string) {
    try {
      await data.dinnerVote.vote(optionId);
    } catch (error) {
      show(explain(error));
    }
    await dinnerVote.reload();
  }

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
    <div className="min-h-screen">
      {toast}
      <PageHeader title={weekend.name} />

      <div className="px-4 pb-10 space-y-6">
        {isAdmin && (
          <Link
            href="/admin/announcements"
            className="btn block bg-sun px-4 py-2.5 text-center text-sm"
          >
            {t.news.manage}
          </Link>
        )}

        <CountdownBanner />

        {dinnerVote.value && (
          <Reveal>
            <DinnerVoteCard vote={dinnerVote.value} onVote={castVote} />
          </Reveal>
        )}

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
              <div key={i} className="h-32 animate-pulse rounded-sticker bg-ink/10" />
            ))}
          </div>
        )}
        {news.value === null && news.failed && <LoadFailed onRetry={news.reload} />}

        {pinned.map((a, i) => (
          <Reveal key={a.id} delay={i * 60}>
            <AnnouncementCard
              announcement={a}
              variant="pinned"
              onReact={(emoji, on) => react(a.id, emoji, on)}
            />
          </Reveal>
        ))}

        {pinned.length > 0 && feed.length > 0 && <Divider className="my-2" />}

        {feed.map((a, i) => (
          <Reveal key={a.id} delay={i * 60}>
            <AnnouncementCard
              announcement={a}
              variant={i % 2 === 0 ? "plain" : "alt"}
              onReact={(emoji, on) => react(a.id, emoji, on)}
            />
          </Reveal>
        ))}

        {news.value?.length === 0 && (
          <div className="py-12 text-center space-y-3">
            <div className="flex justify-center">
              <Starburst size={48} fill="#F6C445" />
            </div>
            <p className="text-sm text-ink/60">{t.news.empty}</p>
          </div>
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
    <div className="flex-1 bg-cream rounded-sticker border-3 border-tomato p-4 text-center shadow-sticker">
      <p className="text-3xl font-black text-tomato tabular-nums"
        style={{ fontVariationSettings: '"wdth" 100, "wght" 900' }}>
        {value ?? "—"}
      </p>
      {detail && (
        <p className="text-[11px] font-semibold text-ink/60 leading-none mt-0.5">{detail}</p>
      )}
      <Kicker className="mt-1 block text-center">{label}</Kicker>
    </div>
  );
}
