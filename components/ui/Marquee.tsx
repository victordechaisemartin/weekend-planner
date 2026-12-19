"use client";

import { usePathname } from "next/navigation";
import { JOIN } from "@/lib/routes";

type Props = {
  items: string[];
};

export default function Marquee({ items }: Props) {
  const pathname = usePathname();
  if (pathname.startsWith("/auth") || pathname === JOIN || pathname === "/setup") return null;

  const text = items.join("  ✦  ") + "  ✦  ";
  const doubled = text + text;

  return (
    <div className="bg-sun overflow-hidden whitespace-nowrap select-none" aria-hidden>
      <div className="motion-safe:animate-marquee inline-block py-2 text-tomato font-extrabold text-sm uppercase tracking-wider"
        style={{ fontVariationSettings: '"wdth" 100, "wght" 700' }}>
        {doubled}
      </div>
      <span className="sr-only">{text}</span>
    </div>
  );
}
