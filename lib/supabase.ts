import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

// Without keys the proxy sends every visitor to /setup, so the fallback values
// only exist to let the project build.
export const supabase = createBrowserClient(
  supabaseUrl ?? "http://localhost:54321",
  supabaseKey ?? "missing-key"
);
