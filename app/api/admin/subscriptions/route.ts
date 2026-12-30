import { NextResponse } from "next/server";
import { getAuthorizedAdminSessionClient } from "@/lib/admin-data";
import { hasTrustedOrigin, isUuid, readJsonObject } from "@/lib/security";
import { recordAdminAudit } from "@/lib/observability";

export async function POST(request: Request) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "طلب غير موثوق" }, { status: 403 });
  const admin = await getAuthorizedAdminSessionClient();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "صيغة الطلب غير صحيحة" }, { status: 400 });
  const userId = String(body.user_id ?? "");
  const productId = String(body.product_id ?? "");
  const startDate = new Date(String(body.start_date ?? ""));
  const endDate = new Date(String(body.end_date ?? ""));

  if (
    !isUuid(userId) ||
    !isUuid(productId) ||
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate <= startDate
  ) {
    return NextResponse.json({ error: "بيانات الاشتراك غير صحيحة" }, { status: 400 });
  }

  const { data: subscriptionId, error } = await admin.rpc("admin_create_subscription", {
    p_user_id: userId,
    p_product_id: productId,
    p_start_date: startDate.toISOString(),
    p_end_date: endDate.toISOString(),
    p_status: "active",
  });

  if (error) {
    return NextResponse.json({ error: "تعذر إنشاء الاشتراك. راجع المستخدم والمنتج." }, { status: 400 });
  }

  await recordAdminAudit("subscription.create", "subscription", subscriptionId, { userId, productId, endDate: endDate.toISOString() });

  return NextResponse.json({ subscription: { id: subscriptionId } }, { status: 201 });
}
