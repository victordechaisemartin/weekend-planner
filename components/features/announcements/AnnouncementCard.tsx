"use client";

import type { Announcement, ReactionEmoji } from "@/lib/data/types";
import { shortDateTime, t } from "@/lib/i18n";
import { parseMessage, type MessageLine } from "@/lib/message";
import { cn } from "@/lib/utils";

type Variant = "pinned" | "lavender" | "mint";

const cardStyles: Record<Variant, string> = {
  pinned: "bg-pink border-pink/50",
  lavender: "bg-lavender/30 border-lavender/40",
  mint: "bg-mint/30 border-mint/40",
};

function Line({ line }: { line: MessageLine }) {
  switch (line.kind) {
    case "blank":
      return <div className="mb-3" />;
    case "heading":
      return <p className="font-extrabold text-base mb-1 text-charcoal">{line.text}</p>;
    case "item":
      return (
        <p className="flex items-start gap-1.5 mb-1 text-sm text-charcoal/90">
          <span>{line.emoji}</span>
          <span>{line.text}</span>
        </p>
      );
    case "text":
      return <p className="text-sm leading-relaxed mb-1 text-charcoal/90">{line.text}</p>;
  }
}

type Props = {
  announcement: Announcement;
  variant: Variant;
  onReact: (emoji: ReactionEmoji, on: boolean) => void;
};

export default function AnnouncementCard({ announcement, variant, onReact }: Props) {
  return (
    <article className={cn("relative rounded-3xl border p-5 space-y-3", cardStyles[variant])}>
      {variant === "pinned" && (
        <span role="img" aria-label={t.news.pinned} className="absolute top-4 right-4 text-lg leading-none select-none">
          📌
        </span>
      )}

      <div className="break-words">
        {parseMessage(announcement.message).map((line, i) => (
          <Line key={i} line={line} />
        ))}
      </div>

      <p className="text-[11px] text-charcoal/60 font-medium">
        {shortDateTime(announcement.createdAt)}
      </p>

      <div className="flex flex-wrap gap-2 pt-1">
        {announcement.reactions.map(({ emoji, count, mine }) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onReact(emoji, !mine)}
            aria-pressed={mine}
            aria-label={`${t.news.react(emoji)} (${count})`}
            className={cn(
              "flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold text-charcoal",
              "transition-all duration-100 hover:scale-110 active:scale-95",
              mine ? "border-charcoal/60 bg-white shadow-sm" : "border-white/70 bg-white/60"
            )}
          >
            <span>{emoji}</span>
            {count > 0 && <span>{count}</span>}
          </button>
        ))}
      </div>
    </article>
  );
}
