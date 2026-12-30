import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type HeroOffer = {
  id: string;
  image_url: string;
  storage_path: string | null;
  title: string;
  subtitle: string;
  target_url: string;
  sort_order: number;
  is_active: boolean;
};

export async function getPublicHeroOffers(): Promise<HeroOffer[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const client = await createClient();
    const { data, error } = await client.from("hero_offers")
      .select("id, image_url, storage_path, title, subtitle, target_url, sort_order, is_active")
      .eq("is_active", true).order("sort_order").order("created_at");
    return error ? [] : (data ?? []) as HeroOffer[];
  } catch {
    return [];
  }
}
