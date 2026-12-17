import { mode } from "@/lib/env";
import { momentKey } from "@/lib/moments";
import { supabase } from "@/lib/supabase";
import { demoStart } from "@/lib/weekend";
import { weekend } from "@/weekend.config";
import { createDemoSource, STORAGE_KEY, type DemoControls } from "./demo/source";
import { createSupabaseSource } from "./supabase/source";
import type { DataSource } from "./types";

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // blocked by the browser's privacy settings
  }
}

function startDemo() {
  const demo = createDemoSource({
    storage: browserStorage(),
    language: weekend.language,
    moments: weekend.moments.map(momentKey),
    startsAt: demoStart(weekend, new Date()),
  });
  if (typeof window !== "undefined") {
    // Keeps two open tabs in step.
    window.addEventListener("storage", (event) => {
      if (event.key === STORAGE_KEY || event.key === null) demo.refresh();
    });
  }
  return demo;
}

const demo = mode === "demo" ? startDemo() : null;

export const data: DataSource = demo?.source ?? createSupabaseSource(supabase);
export const demoControls: DemoControls | null = demo?.controls ?? null;

export * from "./types";
