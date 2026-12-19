"use client";

import { useRef, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  delay?: number;
  className?: string;
  children: React.ReactNode;
};

/** Cards rise 16px and fade in with a spring when they enter the viewport. Replaces .rise CSS. */
export default function Reveal({ delay = 0, className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("motion-safe:transition-all motion-safe:duration-500 motion-safe:ease-out", className)}
      style={
        visible
          ? { opacity: 1, transform: "translateY(0)", transitionDelay: `${delay}ms` }
          : { opacity: 0, transform: "translateY(16px)", transitionDelay: `${delay}ms` }
      }
    >
      {children}
    </div>
  );
}
