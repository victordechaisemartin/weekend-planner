import type { SVGAttributes } from "react";

export type IconProps = { className?: string; size?: number };

type SvgProps = SVGAttributes<SVGSVGElement> & IconProps;

function Svg({ size = 20, className, children, ...props }: SvgProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function BellIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </Svg>
  );
}

export function MusicIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </Svg>
  );
}

export function TrophyIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M7 3h10v6a5 5 0 0 1-10 0V3Z" />
      <path d="M7 6H4.5a2.5 2.5 0 0 0 0 5H7" />
      <path d="M17 6h2.5a2.5 2.5 0 0 1 0 5H17" />
      <path d="M12 14v4" />
      <path d="M8 20h8" />
    </Svg>
  );
}

export function CarIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M6 17H4a2 2 0 0 1-2-2v-4l3-5h14l3 5v4a2 2 0 0 1-2 2h-2" />
      <circle cx="8" cy="17" r="2" />
      <circle cx="16" cy="17" r="2" />
      <path d="M9 17H14" />
    </Svg>
  );
}

export function BikeIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="5" cy="17" r="4" />
      <circle cx="19" cy="17" r="4" />
      <path d="M5 17L10 7H14L19 17" />
      <path d="M10 7H14" />
      <path d="M13 7L15 4H18" />
    </Svg>
  );
}

export function TrainIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="4" y="4" width="16" height="14" rx="3" />
      <circle cx="9" cy="13" r="2" />
      <circle cx="15" cy="13" r="2" />
      <path d="M4 8h16" />
      <path d="M12 4V2" />
    </Svg>
  );
}

export function TentIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3 20L12 4L21 20Z" />
      <path d="M9 20V15a3 3 0 0 1 6 0v5" />
    </Svg>
  );
}

export function VanIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M1 15V9L4 6H20L23 9V15" />
      <path d="M1 15H23" />
      <circle cx="6" cy="15" r="2.5" />
      <circle cx="18" cy="15" r="2.5" />
      <path d="M4 9H12V6" />
      <path d="M12 9H23" />
    </Svg>
  );
}

export function HouseIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3 10L12 3L21 10" />
      <path d="M5 10V20H19V10" />
      <path d="M9 20V14H15V20" />
    </Svg>
  );
}

export function BedIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M2 20V12" />
      <path d="M22 20V15" />
      <path d="M2 15H22" />
      <path d="M2 20H22" />
      <path d="M2 12V15" />
      <path d="M6 15V12a2 2 0 0 1 4 0V15" />
    </Svg>
  );
}

export function MapIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3 7L9 4L15 7L21 4V17L15 20L9 17L3 20V7" />
      <path d="M9 4V17" />
      <path d="M15 7V20" />
    </Svg>
  );
}

export function PinIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7" />
      <circle cx="12" cy="9" r="2.5" />
    </Svg>
  );
}

export function ClockIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </Svg>
  );
}

export function UserIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </Svg>
  );
}

export function PencilIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M15.5 3.5l5 5-11 11H4v-5.5l11-11Z" />
      <path d="M14 5l5 5" />
    </Svg>
  );
}

export function BinIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M10 11v6M14 11v6" />
    </Svg>
  );
}

export function CloseIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

export function PlusIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function CheckIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M20 6L9 17l-5-5" />
    </Svg>
  );
}

export function ChevronIcon({ dir = "down", ...p }: IconProps & { dir?: "up" | "down" | "left" | "right" }) {
  const rotate = { down: 0, up: 180, left: 90, right: -90 }[dir];
  return (
    <Svg style={{ transform: `rotate(${rotate}deg)` }} {...p}>
      <path d="M6 9l6 6 6-6" />
    </Svg>
  );
}
