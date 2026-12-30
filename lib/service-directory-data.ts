import "server-only";
import { createClient } from "@/lib/supabase/server";
import { defaultServiceDirectory, parseServiceDirectory } from "@/lib/service-groups";
import type { Product } from "@/types/product";

export const ICON_BUCKET = "trust-wall";

// Keep the merchandising document alongside existing site settings. The existing
// admin-only RLS policy authorizes changes; product prices stay in products.
export async function readServiceDirectory(products: Product[]) {
  try {
    const client = await createClient();
    const { data, error } = await client.from("site_settings").select("service_directory").eq("id", "main").maybeSingle();
    if (error) return { directory: defaultServiceDirectory(products), error: "حفظ المجموعات يحتاج تحديث قاعدة البيانات 0012_service_directory.sql." };
    return { directory: data?.service_directory ? parseServiceDirectory(data.service_directory) : defaultServiceDirectory(products), error: null };
  } catch {
    return { directory: defaultServiceDirectory(products), error: "تعذر تحميل إعدادات المجموعات؛ تحقق من الاتصال قبل الحفظ." };
  }
}

export async function getPublicServiceDirectory(products: Product[]) {
  const { directory } = await readServiceDirectory(products);
  const available = new Set(products.map((p) => p.id));
  return { ...directory, groups: directory.groups.filter((g) => g.visible).map((g) => ({
    ...g, sections: g.sections.map((s) => ({ ...s, productIds: s.productIds.filter((id) => available.has(id)) })),
  })) };
}
