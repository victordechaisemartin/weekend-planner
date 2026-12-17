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
      className={`flex min-w-[76px] shrink-0 flex-col items-center rounded-2xl px-3 py-2 ${
        quiet ? "bg-charcoal/5" : "bg-pink/20"
      }`}
    >
      <span className="text-lg leading-none" aria-hidden>
        {emoji}
      </span>
      <span className="text-2xl font-black leading-tight tabular-nums text-charcoal">{value}</span>
      <span className="mt-0.5 text-center text-[10px] font-extrabold uppercase leading-tight tracking-wide text-charcoal/70">
        {label}
      </span>
    </li>
  );
}
