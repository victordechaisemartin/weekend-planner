import { BINGO_SIZE, DIFFICULTIES, type BingoSquare, type Difficulty } from "@/lib/data";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LEVELS: Record<Difficulty, { emoji: string; points: number; bg: string; border: string; text: string }> = {
  easy: { emoji: "🌿", points: 1, bg: "#F0FBF7", border: "#8CCBB5", text: "#1F6B51" },
  medium: { emoji: "🌸", points: 2, bg: "#FFF0F5", border: "#F4A7B9", text: "#A3305A" },
  hard: { emoji: "💮", points: 3, bg: "#F5F0FF", border: "#C9B8E8", text: "#65479A" },
  hardcore: { emoji: "🔥", points: 5, bg: "#FFF5EC", border: "#FFB347", text: "#9A4A00" },
};

/** The card of challenges. With `onPick`, its squares are buttons to change them. */
export default function BingoCard({
  squares,
  onPick,
}: {
  squares: BingoSquare[];
  onPick?: (position: number) => void;
}) {
  return (
    <div className="space-y-4">
      <ul className="flex flex-wrap gap-2">
        {DIFFICULTIES.map((level) => {
          const { emoji, points, bg, border, text } = LEVELS[level];
          return (
            <li
              key={level}
              style={{ background: bg, borderColor: border, color: text }}
              className="rounded-full border px-2.5 py-1 text-xs font-bold"
            >
              {emoji} {t.bingo.levels[level]} · {t.scores.points(points)}
            </li>
          );
        })}
      </ul>

      <ul className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: BINGO_SIZE }, (_, position) => {
          const square = squares.find((s) => s.position === position);
          const look = "flex min-h-[76px] w-full flex-col items-center justify-center gap-0.5 rounded-xl border p-1 text-center";
          const style = square && {
            background: square.isBonus ? "#F4A7B9" : LEVELS[square.difficulty].bg,
            borderColor: square.isBonus ? "#2D2D2D" : LEVELS[square.difficulty].border,
            color: square.isBonus ? "#2D2D2D" : LEVELS[square.difficulty].text,
          };
          const content = square && (
            <>
              {!square.isBonus && (
                <span role="img" aria-label={t.bingo.levels[square.difficulty]} className="text-[10px] leading-none">
                  {LEVELS[square.difficulty].emoji}
                </span>
              )}
              <span lang={t.lang} className="max-w-full hyphens-auto break-words text-[10px] font-bold leading-tight sm:text-xs">
                {square.label}
              </span>
            </>
          );
          return (
            <li key={position} className="flex">
              {onPick ? (
                <button
                  type="button"
                  aria-label={`${t.bingo.square(position + 1)} : ${square?.label ?? t.bingo.emptySquare}`}
                  onClick={() => onPick(position)}
                  style={style}
                  className={cn(look, !square && "border-2 border-dashed border-charcoal/25 text-xl text-charcoal/60")}
                >
                  {content ?? "+"}
                </button>
              ) : (
                <div style={style} className={cn(look, !square && "border-charcoal/10")}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
