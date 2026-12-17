import type { MouseEvent, ReactNode } from "react";
import type { Picture, Pin } from "@/lib/data";
import { cn } from "@/lib/utils";

/** The picture of the venue. What is inside is placed over it. */
export default function MapPicture({
  picture,
  className,
  onPick,
  children,
}: {
  picture: Picture;
  className?: string;
  /** Called with the place that was touched, from 0 to 1 */
  onPick?: (x: number, y: number) => void;
  children?: ReactNode;
}) {
  function pick(event: MouseEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const part = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
    onPick?.(part((event.clientX - box.left) / box.width), part((event.clientY - box.top) / box.height));
  }
  return (
    <div
      onClick={onPick && pick}
      className={cn("relative w-full overflow-hidden", onPick && "cursor-crosshair", className)}
      style={{ aspectRatio: `${picture.width} / ${picture.height}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={picture.url} alt="" draggable={false} className="block h-full w-full select-none" />
      {children}
    </div>
  );
}

/** Its place on the picture. The middle of the emoji is the exact point. */
export function pinStyle({ x, y }: { x: number; y: number }, zoom = 1) {
  return {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    // A pin keeps its size on screen when the picture grows.
    transform: `translate(-50%, -1rem) scale(${1 / zoom})`,
    transformOrigin: "50% 1rem",
  };
}

/** An emoji with its name below */
export function PinMark({ pin }: { pin: Omit<Pin, "id"> }) {
  return (
    <span className="flex flex-col items-center">
      <span className="relative flex h-8 w-8 items-center justify-center text-2xl leading-none">
        {pin.highlighted && (
          <span aria-hidden className="absolute inset-0 rounded-full border-4 border-pink motion-safe:animate-ping" />
        )}
        <span aria-hidden className="relative drop-shadow-[0_0_2px_white]">
          {pin.emoji}
        </span>
      </span>
      {pin.name && (
        <span
          className="whitespace-nowrap rounded-full border border-white px-1.5 py-px text-[10px] font-bold leading-tight text-charcoal shadow"
          style={{ background: pin.color }}
        >
          {pin.name}
        </span>
      )}
    </span>
  );
}
