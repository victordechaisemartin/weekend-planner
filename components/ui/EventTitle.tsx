import { weekend } from "@/weekend.config";
import { cn } from "@/lib/utils";

/** The event's name in the outlined festival lettering. */
export default function EventTitle({
  as: Tag = "p",
  withEmoji = true,
  className,
}: {
  as?: "p" | "h1" | "span";
  withEmoji?: boolean;
  className?: string;
}) {
  return (
    <Tag
      className={cn(
        "uppercase leading-none font-[family-name:var(--font-lilita)]",
        className
      )}
      style={{ WebkitTextStroke: "2px #2D2D2D", color: "white" }}
    >
      {weekend.name}
      {withEmoji && ` ${weekend.emoji}`}
    </Tag>
  );
}
