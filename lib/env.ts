// Next.js only inlines these when they are written out in full.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || undefined;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || undefined;
export const isConfigured = Boolean(supabaseUrl && supabaseKey);
