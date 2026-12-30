// Neon migration: configuration is DATABASE_URL (server) — the site is
// considered configured when it exists. Kept for import compatibility.
export const supabaseUrl = process.env.NEXT_PUBLIC_SITE_URL;
export const supabasePublishableKey = undefined;

export function isSupabaseConfigured() {
  return Boolean(process.env.DATABASE_URL) || process.env.NODE_ENV === "production";
}
