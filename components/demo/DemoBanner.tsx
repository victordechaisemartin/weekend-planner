"use client";

import { useState, useSyncExternalStore } from "react";
import { demoControls } from "@/lib/data";
import type { DemoControls, Persona } from "@/lib/data/demo/source";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const PERSONAS: { key: Persona; label: string }[] = [
  { key: "guest", label: t.demo.guest },
  { key: "admin", label: t.demo.admin },
];

export default function DemoBanner() {
  return demoControls ? <Banner controls={demoControls} /> : null;
}

function Banner({ controls }: { controls: DemoControls }) {
  const persona = useSyncExternalStore(
    controls.subscribe,
    controls.getPersona,
    () => "guest" as const
  );
  const [confirming, setConfirming] = useState(false);

  return (
    <aside aria-label={t.demo.label} className="bg-charcoal text-white text-xs">
      <div className="max-w-lg mx-auto px-4 py-2.5 space-y-2">
        <p>
          <strong className="mr-1.5 rounded-full bg-yellow px-2 py-0.5 text-charcoal">
            {t.demo.label}
          </strong>
          {t.demo.explain}
        </p>
        <div className="flex items-center gap-2">
          <div role="group" aria-label={t.demo.seeAs} className="flex items-center gap-1">
            <span className="mr-1 text-white/75">{t.demo.seeAs}</span>
            {PERSONAS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={persona === key}
                onClick={() => controls.setPersona(key)}
                className={cn(
                  "rounded-full px-3 py-1.5 font-bold transition-colors",
                  persona === key ? "bg-pink text-charcoal" : "bg-white/15 hover:bg-white/25"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onBlur={() => setConfirming(false)}
            onClick={() => {
              if (confirming) controls.reset();
              setConfirming(!confirming);
            }}
            className={cn(
              "ml-auto rounded-full px-3 py-1.5 font-semibold",
              confirming ? "bg-yellow text-charcoal" : "underline underline-offset-2"
            )}
          >
            {confirming ? t.demo.confirmReset : t.demo.reset}
          </button>
        </div>
      </div>
    </aside>
  );
}
