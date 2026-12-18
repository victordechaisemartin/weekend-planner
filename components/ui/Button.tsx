import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "sun" | "tomato" | "violet" | "white" | "ink" | "pink" | "lavender" | "mint";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  fullWidth?: boolean;
};

const variants: Record<Variant, string> = {
  sun: "bg-sun text-ink",
  tomato: "bg-tomato text-white",
  violet: "bg-violet text-white",
  white: "bg-white text-ink",
  ink: "bg-ink text-white",
  // shortcut: aliases kept for callers migrated in step 15
  pink: "bg-sun text-ink",
  lavender: "bg-violet text-white",
  mint: "bg-white text-ink",
};

export default function Button({
  variant = "sun",
  fullWidth = false,
  className,
  disabled,
  children,
  ...props
}: Props) {
  return (
    <button
      disabled={disabled}
      className={cn(
        "press inline-flex items-center justify-center gap-2",
        "rounded-full border-3 border-ink shadow-sticker",
        "min-h-11 px-6 py-2.5 text-sm font-extrabold",
        "transition-colors duration-100",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none",
        fullWidth && "w-full",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
