import { NextResponse } from "next/server";
import { getAuthorizedAdminClient } from "@/lib/admin-data";
import { hasTrustedOrigin, isUuid, readJsonObject } from "@/lib/security";
import { recordAdminAudit } from "@/lib/observability";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "طلب غير موثوق" }, { status: 403 });
  const admin = await getAuthorizedAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  if (!isUuid(params.id)) return NextResponse.json({ error: "معرّف غير صحيح" }, { status: 400 });
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "صيغة الطلب غير صحيحة" }, { status: 400 });
  const endDate = new Date(String(body.end_date ?? ""));
  const allowedStatuses = ["active", "expired", "cancelled"];
  const status = String(body.status ?? "active");

  if (Number.isNaN(endDate.getTime()) || !allowedStatuses.includes(status)) {
    return NextResponse.json({ error: "بيانات التحديث غير صحيحة" }, { status: 400 });
  }

  const { data, error } = await admin
    .from("subscriptions")
    .update({ end_date: endDate.toISOString(), status })
    .eq("id", params.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "تعذر تحديث الاشتراك." }, { status: 400 });
  }
  await recordAdminAudit("subscription.update", "subscription", params.id, { endDate: endDate.toISOString(), status });

  return NextResponse.json({ subscription: data });
}
