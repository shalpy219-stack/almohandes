import { NextResponse } from "next/server";
import { getAuthorizedAdminSessionClient } from "@/lib/admin-data";
import { normalizeRole, updateUserPermissionsAtomic, type UserRole } from "@/lib/neon/auth";
import { hasTrustedOrigin, isUuid, readJsonObject } from "@/lib/security";
import { recordAdminAudit } from "@/lib/observability";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "طلب غير موثوق" }, { status: 403 });
  const viewer = await getAuthorizedAdminSessionClient();
  if (!viewer) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }
  const {
    data: { user: actor },
  } = await viewer.auth.getUser();
  if (!actor) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  if (!isUuid(params.id)) return NextResponse.json({ error: "معرّف غير صحيح" }, { status: 400 });
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "صيغة الطلب غير صحيحة" }, { status: 400 });
  const updates: { is_vip?: boolean; role?: UserRole } = {};

  if (typeof body.is_vip === "boolean") {
    updates.is_vip = body.is_vip;
  }

  if (body.role !== undefined) {
    const normalizedRole = normalizeRole(body.role);
    if (!normalizedRole) {
      return NextResponse.json({ error: "قيمة الصلاحية غير صالحة" }, { status: 400 });
    }
    updates.role = normalizedRole;
  }

  if (!Object.keys(updates).length) {
    return NextResponse.json({ error: "لا توجد تغييرات صالحة" }, { status: 400 });
  }

  let result;
  try {
    result = await updateUserPermissionsAtomic({
      targetUserId: params.id,
      actorUserId: actor.id,
      role: updates.role,
      isVip: updates.is_vip,
    });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث صلاحيات المستخدم." }, { status: 500 });
  }

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAdminAudit("profile.permissions_update", "profile", params.id, updates);

  return NextResponse.json({
    profile: {
      id: result.profile.id,
      full_name: result.profile.full_name,
      is_vip: result.profile.is_vip,
      role: result.profile.role,
    },
  });
}
