import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

function burstPoints(n: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

const POINTS = burstPoints(20, 48, 36);

type Props = {
  fill?: string;
  outline?: boolean;
  size?: number | string;
  className?: string;
  children?: React.ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

export default function Starburst({
  fill = "#F6C445",
  outline = false,
  size = 64,
  className,
  children,
  onClick,
  type,
  disabled,
  "aria-label": ariaLabel,
  ...rest
}: Props & { children?: React.ReactNode }) {
  const inner = (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 100 100"
        className={cn(
          "absolute inset-0 w-full h-full motion-safe:animate-spin-slow",
          onClick && "group-hover:motion-safe:[animation-duration:8s]"
        )}
        aria-hidden
      >
        <polygon
          points={POINTS}
          fill={fill}
          stroke={outline ? "#EE5427" : "none"}
          strokeWidth={outline ? "3" : "0"}
        />
      </svg>
      {children && (
        <span className="relative z-10 flex items-center justify-center w-full h-full">
          {children}
        </span>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type={type ?? "button"}
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        className={cn("group inline-flex items-center justify-center", className)}
        {...rest}
      >
        {inner}
      </button>
    );
  }

  return (
    <span className={cn("group inline-flex items-center justify-center", className)} {...(rest as object)}>
      {inner}
    </span>
  );
}
