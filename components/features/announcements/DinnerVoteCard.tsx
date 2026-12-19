"use client";

import type { DinnerVote } from "@/lib/data/types";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import Chip from "@/components/ui/Chip";

type Props = {
  vote: DinnerVote;
  onVote: (optionId: string) => void;
  busy?: boolean;
};

export default function DinnerVoteCard({ vote, onVote, busy }: Props) {
  const maxCount = Math.max(...vote.options.map((o) => o.count), 1);
  const leaderId = vote.options.reduce((best, o) => (o.count > (best?.count ?? -1) ? o : best), vote.options[0])?.id;

  return (
    <article className="rounded-sticker border-3 border-tomato bg-white p-5 shadow-sticker space-y-4">
      <div className="flex items-center gap-2">
        <Chip color="tomato">{t.dinnerVote.chip}</Chip>
      </div>

      <p className="font-bold text-lg text-ink leading-snug">{vote.question}</p>

      <ul className="space-y-2">
        {vote.options.map((option) => {
          const isLeader = option.id === leaderId && maxCount > 0;
          const isMine = option.id === vote.myVote;
          return (
            <li key={option.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onVote(option.id)}
                aria-label={t.dinnerVote.voteButton(option.label)}
                aria-pressed={isMine}
                className={cn(
                  "press w-full flex items-center justify-between gap-3 rounded-sticker border-3 border-tomato px-4 py-3 text-sm font-semibold text-ink",
                  "disabled:opacity-50",
                  isLeader ? "bg-sun" : "bg-white",
                  isMine && "shadow-sticker-press"
                )}
              >
                <span className="flex items-center gap-2">
                  {isMine && <span aria-hidden className="text-base text-tomato">✓</span>}
                  {option.label}
                </span>
                {option.count > 0 && (
                  <span className="tabular-nums text-ink/60">{option.count}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
