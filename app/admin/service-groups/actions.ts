"use server";

import { revalidatePath } from "next/cache";
import { getAuthorizedAdminClient } from "@/lib/admin-data";
import { ICON_BUCKET } from "@/lib/service-directory-data";
import { parseServiceDirectory } from "@/lib/service-groups";
import { recordAdminAudit } from "@/lib/observability";
import { hasValidImageSignature } from "@/lib/security";

export async function saveServiceDirectory(input: unknown) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح. سجّل الدخول بحساب الأدمن." };
  try {
    const directory = parseServiceDirectory(input);
    const iconPrefix = admin.storage.from(ICON_BUCKET).getPublicUrl("service-icons/").data.publicUrl;
    for (const group of directory.groups) {
      if (group.iconUrl && !group.iconUrl.startsWith(iconPrefix)) return { error: "اختر أيقونة جاهزة أو ارفع الصورة من النموذج." };
    }
    const { data: products, error: productError } = await admin.from("products").select("id");
    if (productError) return { error: "تعذر التحقق من الاشتراكات. حاول مرة أخرى." };
    const ids = new Set((products ?? []).map((p: any) => p.id));
    if (directory.groups.some((g) => g.sections.some((s) => s.productIds.some((id) => !ids.has(id))))) return { error: "يوجد اشتراك تم حذفه. حدّث الصفحة وأعد اختيار الاشتراكات." };
    const { data, error } = await admin.from("site_settings").update({ service_directory: directory, updated_at: new Date().toISOString() }).eq("id", "main").select("id").maybeSingle();
    if (error || !data) return { error: "تعذر حفظ المجموعات. تأكد من تفعيل تحديث قاعدة البيانات ثم حاول مجددًا." };
    await recordAdminAudit("service_directory.update", "site_settings", "main", { groups: directory.groups.length });
    for (const path of ["/", "/subscriptions", "/categories", "/admin/service-groups"]) revalidatePath(path);
    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "تعذر حفظ التغييرات" };
  }
}

export async function uploadServiceIcon(form: FormData) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const file = form.get("icon");
  if (!(file instanceof File) || !file.size || file.size > 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) return { error: "اختر صورة PNG أو JPG أو WebP بحجم أقل من 1 ميجابايت." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasValidImageSignature(bytes, file.type)) return { error: "محتوى الملف ليس صورة صالحة." };
  try {
    const extension = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : "webp";
    const path = `service-icons/${crypto.randomUUID()}.${extension}`;
    const { error } = await admin.storage.from(ICON_BUCKET).upload(path, bytes, { contentType: file.type, cacheControl: "31536000", upsert: false });
    if (error) return { error: "تعذر رفع الأيقونة. حاول مرة أخرى." };
    await recordAdminAudit("service_icon.upload", "storage_object", path, { size: file.size, type: file.type });
    return { url: admin.storage.from(ICON_BUCKET).getPublicUrl(path).data.publicUrl };
  } catch { return { error: "تعذر الاتصال بخدمة الصور." }; }
}
