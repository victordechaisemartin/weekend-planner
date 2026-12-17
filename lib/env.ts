// Next.js only inlines these when they are written out in full.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || undefined;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || undefined;

/**
 * demo:   no key at all, the app runs on the example weekend
 * real:   both keys, the app uses Supabase
 * broken: one key is missing. It must not fall back to the demo, or guests of
 *         a real weekend would fill in an app that forgets everything.
 */
export type Mode = "demo" | "real" | "broken";

export function modeFor(url?: string, key?: string): Mode {
  if (url && key) return "real";
  return url || key ? "broken" : "demo";
}

export const mode = modeFor(supabaseUrl, supabaseKey);
