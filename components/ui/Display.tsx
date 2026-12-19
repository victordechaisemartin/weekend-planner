import { cn } from "@/lib/utils";
import DropLetters from "./DropLetters";

const sizes = {
  md: "text-2xl",
  lg: "text-4xl",
  xl: "text-6xl",
};

type Props = {
  as?: "h1" | "h2" | "h3" | "p" | "span";
  size?: keyof typeof sizes;
  className?: string;
  children: React.ReactNode;
};

export default function Display({ as: Tag = "h1", size = "lg", className, children }: Props) {
  return (
    <Tag className={cn("extrude", sizes[size], className)}>
      {typeof children === "string" ? <DropLetters text={children} /> : children}
    </Tag>
  );
}
