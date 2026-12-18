import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "sun" | "violet" | "white" | "ink" | "tomato";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  fullWidth?: boolean;
};

const variants: Record<Variant, string> = {
  sun:    "bg-sun text-ink border-ink hover:brightness-105 active:brightness-95",
  violet: "bg-violet/20 text-ink border-ink hover:brightness-105 active:brightness-95",
  white:  "bg-white text-ink border-ink hover:bg-sky active:brightness-95",
  ink:    "bg-ink text-white border-ink hover:brightness-110 active:brightness-90",
  tomato: "bg-tomato text-white border-ink hover:brightness-110 active:brightness-90",
};

export default function PastelButton({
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
        "inline-flex items-center justify-center gap-2",
        "rounded-full border px-6 py-2.5 text-sm font-semibold tracking-wide",
        "transition-all duration-150 ease-in-out",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:brightness-100",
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
