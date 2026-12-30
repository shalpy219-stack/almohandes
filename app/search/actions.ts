"use server";
import { createClient } from "@/lib/supabase/server";
import { consumeRateLimit, requestFingerprint } from "@/lib/security";

export async function logSearchQuery(query: string, resultsCount: number) {
  const clean = query.trim().slice(0, 120);
  if (clean.length < 2) return;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const identity = user?.id ?? await requestFingerprint("anonymous-search");
  if (!(await consumeRateLimit("search", identity, 60, 3600))) return;
  await supabase.from("search_events").insert({ user_id: user?.id ?? null, query: clean.toLocaleLowerCase("ar"), results_count: Math.max(0, resultsCount) });
}
