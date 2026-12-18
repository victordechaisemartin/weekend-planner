import { cn } from "@/lib/utils";

export default function Divider({ className }: { className?: string }) {
  return <div className={cn("my-4 border-t-2 border-dashed border-ink/20", className)} aria-hidden />;
}
