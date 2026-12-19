import { weekend } from "@/weekend.config";
import { cn } from "@/lib/utils";
import DropLetters from "./DropLetters";

/** The event's name in the extruded Lammana style. */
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
    <Tag className={cn("extrude inline-block", className)}>
      <DropLetters text={withEmoji ? `${weekend.name} ${weekend.emoji}` : weekend.name} />
    </Tag>
  );
}
