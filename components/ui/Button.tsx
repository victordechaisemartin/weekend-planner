import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "sun" | "tomato" | "cream" | "white" | "ink" | "brick" | "danger";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  fullWidth?: boolean;
};

const variants: Record<Variant, string> = {
  default: "bg-cream",
  sun: "bg-sun",
  white: "bg-cream",
  tomato: "bg-tomato !text-cream",
  cream: "bg-cream",
  ink: "bg-ink !text-cream",
  brick: "bg-cream !text-brick !border-brick",
  danger: "bg-cream !text-brick !border-brick",
};

export default function Button({
  variant = "default",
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
        "btn inline-flex items-center justify-center gap-2",
        "min-h-11 px-6 py-2.5 text-sm",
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
