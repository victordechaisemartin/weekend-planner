import { cn } from "@/lib/utils";

type Color = "sun" | "tomato" | "violet" | "white" | "sky";

const colors: Record<Color, string> = {
  sun: "bg-sun",
  tomato: "bg-tomato",
  violet: "bg-violet",
  white: "bg-white",
  sky: "bg-sky",
};

type Props = {
  color?: Color;
  tilt?: "left" | "right" | "none";
  as?: "article" | "section" | "div";
  className?: string;
  children: React.ReactNode;
};

export default function Sticker({ color = "white", tilt = "none", as: Tag = "div", className, children }: Props) {
  return (
    <Tag
      className={cn(
        "sticker",
        colors[color],
        tilt === "left" && "sticker-tilt-left",
        tilt === "right" && "sticker-tilt-right",
        className
      )}
    >
      {children}
    </Tag>
  );
}
