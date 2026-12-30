import { NextResponse } from "next/server";
import { getAuthorizedAdminClient } from "@/lib/admin-data";
import { hasTrustedOrigin, isUuid, readJsonObject } from "@/lib/security";
import { recordAdminAudit } from "@/lib/observability";
import { createClient } from "@/lib/supabase/server";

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
  const updates: { is_vip?: boolean; role?: "user" | "admin" } = {};

  if (typeof body.is_vip === "boolean") {
    updates.is_vip = body.is_vip;
  }

  if (body.role === "user" || body.role === "admin") {
    updates.role = body.role;
  }

  if (!Object.keys(updates).length) {
    return NextResponse.json({ error: "لا توجد تغييرات صالحة" }, { status: 400 });
  }

  if (updates.role === "user") {
    const viewer = await createClient();
    const { data: { user } } = await viewer.auth.getUser();
    if (user?.id === params.id) return NextResponse.json({ error: "لا يمكنك إزالة صلاحية الأدمن من حسابك الحالي." }, { status: 409 });
  }

  const { data, error } = await admin
    .from("profiles")
    .update(updates)
    .eq("id", params.id)
    .select("id, full_name, is_vip, role")
    .single();

  if (error) {
    return NextResponse.json({ error: "تعذر تحديث صلاحيات المستخدم." }, { status: 400 });
  }
  if (updates.role) await admin.from("app_users").update({ role: updates.role }).eq("id", params.id);
  await recordAdminAudit("profile.permissions_update", "profile", params.id, updates);

  return NextResponse.json({ profile: data });
}
