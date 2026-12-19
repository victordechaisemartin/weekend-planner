import Starburst from "@/components/ui/Starburst";
import Kicker from "@/components/ui/Kicker";

/** A number with its name, in a row that scrolls sideways */
export default function CountChip({
  label,
  value,
  quiet = false,
}: {
  emoji?: string;
  label: string;
  value: number;
  quiet?: boolean;
}) {
  return (
    <li className="flex shrink-0 flex-col items-center gap-1">
      <Starburst size={56} fill={quiet ? "#FDEBD3" : "#F6C445"} outline>
        <span
          className="font-black text-ink tabular-nums text-lg leading-none"
          style={{ fontVariationSettings: '"wdth" 100, "wght" 900' }}
        >
          {value}
        </span>
      </Starburst>
      <Kicker>{label}</Kicker>
    </li>
  );
}
