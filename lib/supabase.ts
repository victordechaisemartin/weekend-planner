import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

// The demo never calls Supabase: the fallback values only let the project build.
export const supabase = createBrowserClient(
  supabaseUrl ?? "http://localhost:54321",
  supabaseKey ?? "missing-key"
);
