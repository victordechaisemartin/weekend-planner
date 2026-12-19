import { cn } from "@/lib/utils";

type Props = {
  as?: "p" | "span" | "h2" | "h3";
  className?: string;
  children: React.ReactNode;
};

export default function Kicker({ as: Tag = "p", className, children }: Props) {
  return <Tag className={cn("kicker", className)}>{children}</Tag>;
}
