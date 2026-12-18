import { cn } from "@/lib/utils";

type Color = "sun" | "tomato" | "violet" | "white" | "sky" | "ink";

const colors: Record<Color, string> = {
  sun: "bg-sun text-ink",
  tomato: "bg-tomato text-white",
  violet: "bg-violet text-white",
  white: "bg-white text-ink",
  sky: "bg-sky text-ink",
  ink: "bg-ink text-white",
};

type Props = {
  color?: Color;
  tilt?: "left" | "right" | "none";
  className?: string;
  children: React.ReactNode;
};

export default function Chip({ color = "sun", tilt = "none", className, children }: Props) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border-3 border-ink px-2.5 py-0.5 text-xs font-extrabold",
        colors[color],
        tilt === "left" && "sticker-tilt-left",
        tilt === "right" && "sticker-tilt-right",
        className
      )}
    >
      {children}
    </span>
  );
}
