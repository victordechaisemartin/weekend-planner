/** A number with its name, in a row that scrolls sideways */
export default function CountChip({
  emoji,
  label,
  value,
  quiet = false,
}: {
  emoji: string;
  label: string;
  value: number;
  quiet?: boolean;
}) {
  return (
    <li
      className={`flex min-w-[76px] shrink-0 flex-col items-center rounded-sticker border-3 border-ink px-3 py-2 shadow-sticker ${
        quiet ? "bg-sky" : "bg-sun"
      }`}
    >
      <span className="text-lg leading-none" aria-hidden>
        {emoji}
      </span>
      <span className="font-display text-2xl leading-tight tabular-nums text-ink">{value}</span>
      <span className="mt-0.5 text-center text-[10px] font-extrabold uppercase leading-tight tracking-wide text-ink/70">
        {label}
      </span>
    </li>
  );
}
