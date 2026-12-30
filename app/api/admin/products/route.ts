import { NextResponse } from "next/server";
import { getAuthorizedAdminClient } from "@/lib/admin-data";
import { cleanText, hasTrustedOrigin, readJsonObject } from "@/lib/security";
import { recordAdminAudit } from "@/lib/observability";
import { slugify } from "@/lib/text";

export async function POST(request: Request) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "طلب غير موثوق" }, { status: 403 });
  const admin = await getAuthorizedAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "صيغة الطلب غير صحيحة" }, { status: 400 });
  const name = cleanText(body.name, 160);
  const price = Number(body.price);
  const oldPrice = body.old_price === null || body.old_price === undefined || body.old_price === "" ? null : Number(body.old_price);
  const salesCount = Number(body.sales_count ?? 0);
  const durationDays = Number(body.duration_days);

  if (!name || !Number.isFinite(price) || price < 0 || (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < price)) || !Number.isInteger(salesCount) || salesCount < 0 || !Number.isInteger(durationDays) || durationDays < 1) {
    return NextResponse.json({ error: "بيانات المنتج غير صحيحة" }, { status: 400 });
  }

  const { data, error } = await admin
    .from("products")
    .insert({
      name,
      slug: slugify(name),
      description: cleanText(body.description, 4000),
      price,
      old_price: oldPrice,
      sales_count: salesCount,
      activation_label: cleanText(body.activation_label ?? "تفعيل سريع", 80),
      duration_days: durationDays,
      duration_label: cleanText(body.duration_label ?? `${durationDays} يوم`, 80),
      warranty: cleanText(body.warranty ?? "حسب الباقة", 120),
      type: cleanText(body.type ?? "اشتراك", 80),
      category: cleanText(body.category ?? "Productivity", 80),
      is_vip_membership: Boolean(body.is_vip_membership),
      image_url: body.image_url ? cleanText(body.image_url, 2048) : null,
      image_storage_path: body.image_storage_path ? cleanText(body.image_storage_path, 512) : null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "تعذر حفظ المنتج. راجع البيانات وحاول مجددًا." }, { status: 400 });
  }
  await recordAdminAudit("product.create", "product", data.id, { name: data.name, price: data.price });

  return NextResponse.json({ product: data }, { status: 201 });
}
