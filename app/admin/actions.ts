"use server";

import { revalidatePath } from "next/cache";
import { normalizeStoreSettings, type StoreSettings } from "@/lib/store-settings";
import { getAuthorizedAdminClient, getAuthorizedAdminSessionClient } from "@/lib/admin-data";
import { normalizeRole, updateUserPermissionsAtomic } from "@/lib/neon/auth";
import { fallbackProducts } from "@/lib/products";
import { recordAdminAudit, reportServerError } from "@/lib/observability";
import { cleanText, hasValidImageSignature, isUuid } from "@/lib/security";
import { slugify } from "@/lib/text";

export type ProductFormData = {
  id?: string;
  name: string;
  description: string;
  price: number;
  duration_days: number;
  duration_label: string;
  warranty: string;
  type: string;
  category: string;
  is_vip_membership: boolean;
  image_url?: string | null;
  image_storage_path?: string | null;
  old_price?: number | null;
  sales_count?: number;
  activation_label?: string;
};

export type SubscriptionFormData = {
  user_id: string;
  product_id: string;
  start_date: string;
  end_date: string;
  status?: "active" | "expired" | "cancelled";
};

export async function seedCatalogue() {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };

  const catalogue = [
    ...fallbackProducts.map(({ id: _id, ...product }) => product),
    {
      slug: "bundle-ai-starter",
      name: "باقة الذكاء الاصطناعي",
      description: "ChatGPT Plus + Gemini Pro + Grammarly Pro",
      price: 669, old_price: 747, duration_days: 30, duration_label: "شهر", warranty: "حسب كل خدمة", type: "3 خدمات", category: "Bundles", is_vip_membership: false, image_url: null,
    },
    {
      slug: "bundle-creator",
      name: "باقة المصمم",
      description: "Canva Pro + Adobe Creative Cloud + Envato Elements",
      price: 789, old_price: 897, duration_days: 30, duration_label: "شهر", warranty: "حسب كل خدمة", type: "3 خدمات", category: "Bundles", is_vip_membership: false, image_url: null,
    },
    {
      slug: "bundle-productivity",
      name: "باقة العمل والدراسة",
      description: "Microsoft 365 + Notion Education + iLovePDF Premium",
      price: 269, old_price: 297, duration_days: 365, duration_label: "سنة", warranty: "حسب كل خدمة", type: "3 خدمات", category: "Bundles", is_vip_membership: false, image_url: null,
    },
  ];
  const { error } = await admin
    .from("products")
    .upsert(catalogue, { onConflict: "slug" });

  if (error) return { error: error.message };
  await recordAdminAudit("catalogue.seed", "product", null, { count: catalogue.length });

  revalidatePath("/");
  revalidatePath("/bundle-builder");
  revalidatePath("/admin");
  return { success: true, count: catalogue.length };
}

export async function upsertProduct(product: ProductFormData) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };

  if (
    !product.name.trim() ||
    !Number.isFinite(product.price) ||
    product.price < 0 ||
    (product.old_price != null && (!Number.isFinite(product.old_price) || product.old_price < product.price)) ||
    !Number.isInteger(product.sales_count ?? 0) ||
    (product.sales_count ?? 0) < 0 ||
    !Number.isInteger(product.duration_days) ||
    product.duration_days < 1
  ) {
    return { error: "بيانات المنتج غير صحيحة" };
  }

  const payload = {
    name: cleanText(product.name, 160),
    description: cleanText(product.description, 4000),
    price: product.price,
    duration_days: product.duration_days,
    duration_label: cleanText(product.duration_label, 80),
    warranty: cleanText(product.warranty, 120),
    type: cleanText(product.type, 80),
    category: cleanText(product.category, 80),
    is_vip_membership: product.is_vip_membership,
    image_url: product.image_url ?? null,
    image_storage_path: product.image_storage_path ?? null,
    old_price: product.old_price ?? null,
    sales_count: product.sales_count ?? 0,
    activation_label: cleanText(product.activation_label ?? "تفعيل سريع", 80),
  };

  const previousImage = product.id
    ? await admin.from("products").select("image_storage_path").eq("id", product.id).maybeSingle()
    : null;
  const query = product.id
    ? admin.from("products").update(payload).eq("id", product.id)
    : admin.from("products").insert({
        ...payload,
        slug: slugify(`${product.name}-${product.type}-${product.duration_label}-${Date.now().toString(36)}`),
      });

  const { data, error } = await query.select("*").single();
  if (error) return { error: error.message };
  const previousPath = previousImage?.data?.image_storage_path as string | null | undefined;
  if (previousPath && previousPath !== payload.image_storage_path) {
    const { error: storageError } = await admin.storage.from("product-images").remove([previousPath]);
    if (storageError) await reportServerError("product_image_cleanup", storageError, { productId: data.id });
  }
  await recordAdminAudit(product.id ? "product.update" : "product.create", "product", data.id, { name: data.name, price: data.price, salesCount: data.sales_count });

  revalidatePath("/");
  revalidatePath("/bundle-builder");
  revalidatePath("/admin");
  return { data };
}

export async function uploadProductImage(formData: FormData) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return { error: "اختر صورة JPG أو PNG أو WebP بحد أقصى 5 ميجابايت" };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasValidImageSignature(bytes, file.type)) return { error: "محتوى الملف ليس صورة صالحة." };
  const extension = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg";
  const path = `products/${crypto.randomUUID()}.${extension}`;
  const { error } = await admin.storage.from("product-images").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: error.message };
  const { data } = admin.storage.from("product-images").getPublicUrl(path);
  await recordAdminAudit("product.image.upload", "product_image", null, { path, type: file.type, size: file.size });
  return { data: { image_url: data.publicUrl, image_storage_path: path } };
}

export async function deleteProduct(productId: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };

  if (!isUuid(productId)) return { error: "معرّف المنتج غير صحيح" };
  const { data: product } = await admin.from("products").select("image_storage_path").eq("id", productId).maybeSingle();
  const { error } = await admin.from("products").delete().eq("id", productId);
  if (error) return { error: "لا يمكن حذف منتج مرتبط باشتراكات حالية." };
  if (product?.image_storage_path) {
    const { error: storageError } = await admin.storage.from("product-images").remove([product.image_storage_path]);
    if (storageError) await reportServerError("product_image_delete", storageError, { productId });
  }
  await recordAdminAudit("product.delete", "product", productId);

  revalidatePath("/");
  revalidatePath("/bundle-builder");
  revalidatePath("/admin");
  return { success: true };
}

export async function createSubscription(subscription: SubscriptionFormData) {
  const admin = await getAuthorizedAdminSessionClient();
  if (!admin) return { error: "غير مصرح" };

  const start = new Date(subscription.start_date);
  const end = new Date(subscription.end_date);

  if (
    !isUuid(subscription.user_id) ||
    !isUuid(subscription.product_id) ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return { error: "بيانات الاشتراك غير صحيحة" };
  }

  const { data: subscriptionId, error } = await admin.rpc("admin_create_subscription", {
    p_user_id: subscription.user_id,
    p_product_id: subscription.product_id,
    p_start_date: start.toISOString(),
    p_end_date: end.toISOString(),
    p_status: subscription.status ?? "active",
  });

  if (error) { await reportServerError("admin_subscription_create", error, { code: error.code }); return { error: "تعذر إنشاء الاشتراك. راجع المستخدم والمنتج والتواريخ." }; }
  await recordAdminAudit("subscription.create", "subscription", subscriptionId, { userId: subscription.user_id, productId: subscription.product_id, endDate: end.toISOString() });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { data: { id: subscriptionId } };
}

export async function updateSubscription(
  subscriptionId: string,
  endDate: string,
  status: "active" | "expired" | "cancelled" = "active",
) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };

  const end = new Date(endDate);
  if (!isUuid(subscriptionId) || Number.isNaN(end.getTime())) return { error: "تاريخ الانتهاء أو معرّف الاشتراك غير صحيح" };

  const { data, error } = await admin
    .from("subscriptions")
    .update({ end_date: end.toISOString(), status })
    .eq("id", subscriptionId)
    .select("*")
    .single();

  if (error) return { error: error.message };
  await recordAdminAudit("subscription.update", "subscription", subscriptionId, { endDate: end.toISOString(), status });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { data };
}

export async function deleteSubscription(subscriptionId: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };

  if (!isUuid(subscriptionId)) return { error: "معرّف الاشتراك غير صحيح" };
  const { error } = await admin
    .from("subscriptions")
    .delete()
    .eq("id", subscriptionId);

  if (error) return { error: error.message };
  await recordAdminAudit("subscription.delete", "subscription", subscriptionId);

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateUserVip(userId: string, isVip: boolean) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };

  if (!isUuid(userId)) return { error: "معرّف المستخدم غير صحيح" };
  const { error } = await admin
    .from("profiles")
    .update({ is_vip: isVip })
    .eq("id", userId);

  if (error) return { error: error.message };
  await recordAdminAudit("user.vip_update", "profile", userId, { isVip });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateUserRole(userId: string, role: "user" | "admin") {
  const viewer = await getAuthorizedAdminSessionClient();
  if (!viewer) return { error: "غير مصرح" };
  const {
    data: { user: actor },
  } = await viewer.auth.getUser();
  if (!actor) return { error: "غير مصرح" };
  const normalizedRole = normalizeRole(role);
  if (!isUuid(userId) || !normalizedRole) return { error: "بيانات غير صحيحة" };
  const result = await updateUserPermissionsAtomic({
    targetUserId: userId,
    actorUserId: actor.id,
    role: normalizedRole,
  });
  if (!result.ok) return { error: result.error };
  await recordAdminAudit("user.role_update", "profile", userId, { role: normalizedRole });
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateSupportTicket(
  ticketId: string,
  status: "open" | "in_progress" | "closed",
  adminReply: string,
) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };

  if (!isUuid(ticketId) || !["open", "in_progress", "closed"].includes(status) || adminReply.length > 4000) {
    return { error: "بيانات التذكرة غير صحيحة" };
  }

  const { data, error } = await admin
    .from("support_tickets")
    .update({
      status,
      admin_reply: adminReply.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", ticketId)
    .select("*")
    .single();

  if (error) return { error: error.message };
  await recordAdminAudit("ticket.update", "support_ticket", ticketId, { status, hasReply: Boolean(adminReply.trim()) });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { data };
}

export async function deleteSupportTicket(ticketId: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };

  if (!isUuid(ticketId)) return { error: "معرّف التذكرة غير صحيح" };
  const { error } = await admin.from("support_tickets").delete().eq("id", ticketId);
  if (error) return { error: error.message };
  await recordAdminAudit("ticket.delete", "support_ticket", ticketId);

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function confirmPendingOrder(orderId: string) {
  const admin = await getAuthorizedAdminSessionClient();
  if (!admin) return { error: "غير مصرح" };

  if (!isUuid(orderId)) return { error: "معرّف الطلب غير صحيح" };
  const { data: subscriptionId, error } = await admin.rpc("confirm_pending_order", { p_order_id: orderId });
  if (error) { await reportServerError("confirm_pending_order", error, { code: error.code, orderId }); return { error: "تعذر تأكيد الطلب بأمان. لم يتم إجراء تفعيل جزئي." }; }
  await recordAdminAudit("cash_order.confirm", "pending_order", orderId, { subscriptionId });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function rejectPendingOrder(orderId: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  if (!isUuid(orderId)) return { error: "معرّف الطلب غير صحيح" };
  const { data, error } = await admin
    .from("pending_orders")
    .update({ status: "rejected" })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "الطلب لم يعد قيد الانتظار. حدّث الصفحة وراجع حالته." };
  await recordAdminAudit("cash_order.reject", "pending_order", orderId);
  revalidatePath("/admin");
  return { success: true };
}

export async function confirmWalletDeposit(depositId: string) {
  const admin = await getAuthorizedAdminSessionClient();
  if (!admin) return { error: "غير مصرح" };
  if (!isUuid(depositId)) return { error: "معرّف الإيداع غير صحيح" };
  const { data, error } = await admin.rpc("confirm_wallet_deposit", { p_deposit_id: depositId });
  if (error) return { error: error.message };
  await recordAdminAudit("wallet_deposit.confirm", "wallet_deposit", depositId, { credited: Number(data) });
  revalidatePath("/admin"); revalidatePath("/dashboard");
  return { success: true, credited: Number(data) };
}

export async function rejectWalletDeposit(depositId: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  if (!isUuid(depositId)) return { error: "معرّف الإيداع غير صحيح" };
  const { data, error } = await admin.from("wallet_deposits").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", depositId).eq("status", "pending").select("id").maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "طلب الإيداع لم يعد قيد المراجعة. حدّث الصفحة وراجع حالته." };
  await recordAdminAudit("wallet_deposit.reject", "wallet_deposit", depositId);
  revalidatePath("/admin"); revalidatePath("/dashboard");
  return { success: true };
}

export async function upsertCategory(input: { id?: string; slug: string; name_ar: string; description: string; is_featured: boolean }) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const payload = { slug: input.slug.trim(), name_ar: input.name_ar.trim(), description: input.description.trim() || null, is_featured: input.is_featured };
  if (!payload.slug || !payload.name_ar) return { error: "اسم الفئة ورمزها مطلوبان" };
  const query = input.id ? admin.from("categories").update(payload).eq("id", input.id) : admin.from("categories").insert(payload);
  const { error } = await query;
  if (error) return { error: error.message };
  revalidatePath("/admin"); revalidatePath("/categories"); revalidatePath("/");
  return { success: true };
}

export async function deleteCategory(categoryId: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const { error } = await admin.from("categories").delete().eq("id", categoryId);
  if (error) return { error: error.message };
  revalidatePath("/admin"); revalidatePath("/categories");
  return { success: true };
}

export async function updateFeaturedProduct(productId: string, isFeatured: boolean) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const { error } = await admin.from("products").update({ is_featured: isFeatured }).eq("id", productId);
  if (error) return { error: error.message };
  revalidatePath("/"); revalidatePath("/admin");
  return { success: true };
}

export async function updateSiteSettings(input: { customer_base: number; rating_base_count: number; rating_base_average: number; subscription_base: number; featured_mode: "auto" | "manual"; trust_wall_layout: "grid" | "slider"; trust_wall_limit: number }) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  if (input.customer_base < 0 || input.subscription_base < 0 || input.rating_base_count < 0 || input.rating_base_average < 0 || input.rating_base_average > 5 || input.trust_wall_limit < 1 || input.trust_wall_limit > 30) return { error: "إعدادات غير صحيحة" };
  const { error } = await admin.from("site_settings").upsert({ id: "main", ...input, updated_at: new Date().toISOString() });
  if (error) return { error: error.message };
  if (input.featured_mode === "auto") {
    const { data: subscriptions } = await admin.from("subscriptions").select("product_id");
    const { data: products } = await admin.from("products").select("id, category");
    const counts = new Map<string, number>();
    for (const item of subscriptions ?? []) counts.set(item.product_id, (counts.get(item.product_id) ?? 0) + 1);
    const ranked = (products ?? []).filter((item: any) => item.category !== "Bundles").sort((a: any, b: any) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0)).slice(0, 6);
    await admin.from("products").update({ is_featured: false }).neq("category", "Bundles");
    for (const [index, product] of ranked.entries()) await admin.from("products").update({ is_featured: true, featured_rank: index }).eq("id", product.id);
  }
  await recordAdminAudit("site_settings.update", "site_settings", "main", { featuredMode: input.featured_mode, trustWallLimit: input.trust_wall_limit });
  revalidatePath("/"); revalidatePath("/admin");
  return { success: true };
}

export async function uploadTrustMedia(formData: FormData) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) return { error: "اختر صورة JPG أو PNG أو WebP بحد أقصى 5 ميجابايت" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasValidImageSignature(bytes, file.type)) return { error: "محتوى الملف ليس صورة صالحة." };
  const extension = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg";
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await admin.storage.from("trust-wall").upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return { error: uploadError.message };
  const { data: publicFile } = admin.storage.from("trust-wall").getPublicUrl(path);
  const { error } = await admin.from("trust_media").insert({ image_url: publicFile.publicUrl, storage_path: path, category: formData.get("category") === "payment" ? "payment" : "testimonial", alt_text: String(formData.get("alt_text") || "تجربة عميل مع منصة المهندس"), sort_order: Number(formData.get("sort_order") || 0) });
  if (error) { await admin.storage.from("trust-wall").remove([path]); return { error: error.message }; }
  await recordAdminAudit("trust_media.upload", "trust_media", null, { path, type: file.type, size: file.size });
  revalidatePath("/"); revalidatePath("/admin");
  return { success: true };
}

export async function updateTrustMedia(id: string, input: { category: "testimonial" | "payment"; alt_text: string; sort_order: number; is_visible: boolean }) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const { error } = await admin.from("trust_media").update(input).eq("id", id);
  if (error) return { error: error.message };
  await recordAdminAudit("trust_media.update", "trust_media", id, { visible: input.is_visible, sortOrder: input.sort_order });
  revalidatePath("/"); revalidatePath("/admin"); return { success: true };
}

export async function deleteTrustMedia(id: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const { data } = await admin.from("trust_media").select("storage_path").eq("id", id).maybeSingle();
  const { error } = await admin.from("trust_media").delete().eq("id", id);
  if (error) return { error: error.message };
  if (data?.storage_path) {
    const { error: storageError } = await admin.storage.from("trust-wall").remove([data.storage_path]);
    if (storageError) await reportServerError("trust_media_storage_cleanup", storageError, { id });
  }
  await recordAdminAudit("trust_media.delete", "trust_media", id);
  revalidatePath("/"); revalidatePath("/admin"); return { success: true };
}

export async function upsertSiteBenefit(input: { id?: string; title: string; description: string; icon_key: string; sort_order: number; is_visible: boolean }) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  if (!input.title.trim() || !input.description.trim()) return { error: "العنوان والوصف مطلوبان" };
  const query = input.id ? admin.from("site_benefits").update(input).eq("id", input.id) : admin.from("site_benefits").insert(input);
  const { error } = await query; if (error) return { error: error.message };
  revalidatePath("/"); revalidatePath("/admin"); return { success: true };
}

export async function deleteSiteBenefit(id: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const { error } = await admin.from("site_benefits").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/"); revalidatePath("/admin"); return { success: true };
}

function safeOfferTarget(value: string) {
  const target = value.trim();
  if (!target) return "";
  if (target.startsWith("/") && !target.startsWith("//")) return target;
  try { return new URL(target).protocol === "https:" ? target : null; } catch { return null; }
}

export async function listHeroOffers() {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح", data: [] };
  const { data, error } = await admin.from("hero_offers")
    .select("id, image_url, storage_path, title, subtitle, target_url, sort_order, is_active")
    .order("sort_order").order("created_at");
  return error ? { error: error.message, data: [] } : { data: data ?? [] };
}

export async function createHeroOffer(form: FormData) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const file = form.get("file");
  const suppliedUrl = String(form.get("image_url") ?? "").trim();
  const target = safeOfferTarget(String(form.get("target_url") ?? ""));
  if (target === null) return { error: "الرابط يجب أن يكون مسارًا داخليًا أو رابط HTTPS" };
  let imageUrl = "";
  let storagePath: string | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) return { error: "اختر صورة JPG أو PNG أو WebP بحد أقصى 5 ميجابايت" };
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!hasValidImageSignature(bytes, file.type)) return { error: "محتوى الملف ليس صورة صالحة" };
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    storagePath = `offers/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await admin.storage.from("hero-offers").upload(storagePath, bytes, { contentType: file.type, upsert: false });
    if (uploadError) return { error: uploadError.message };
    imageUrl = admin.storage.from("hero-offers").getPublicUrl(storagePath).data.publicUrl;
  } else {
    try { if (new URL(suppliedUrl).protocol !== "https:") throw new Error(); imageUrl = suppliedUrl; }
    catch { return { error: "أدخل رابط صورة HTTPS أو ارفع ملفًا" }; }
  }
  const { error } = await admin.from("hero_offers").insert({
    image_url: imageUrl, storage_path: storagePath,
    title: cleanText(String(form.get("title") ?? ""), 100),
    subtitle: cleanText(String(form.get("subtitle") ?? ""), 160),
    target_url: target,
    sort_order: Number(form.get("sort_order") ?? 0) || 0,
    is_active: form.get("is_active") === "on",
  });
  if (error) {
    if (storagePath) await admin.storage.from("hero-offers").remove([storagePath]);
    return { error: error.message };
  }
  await recordAdminAudit("hero_offer.create", "hero_offer", null);
  revalidatePath("/"); revalidatePath("/admin");
  return { success: true };
}

export async function updateHeroOffer(id: string, input: { title: string; subtitle: string; target_url: string; sort_order: number; is_active: boolean }) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  if (!isUuid(id)) return { error: "معرّف العرض غير صحيح" };
  const target = safeOfferTarget(input.target_url);
  if (target === null || !Number.isInteger(input.sort_order)) return { error: "بيانات العرض غير صحيحة" };
  const { error } = await admin.from("hero_offers").update({
    title: cleanText(input.title, 100), subtitle: cleanText(input.subtitle, 160),
    target_url: target, sort_order: input.sort_order, is_active: input.is_active,
  }).eq("id", id);
  if (error) return { error: error.message };
  await recordAdminAudit("hero_offer.update", "hero_offer", id);
  revalidatePath("/"); revalidatePath("/admin");
  return { success: true };
}

export async function deleteHeroOffer(id: string) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  if (!isUuid(id)) return { error: "معرّف العرض غير صحيح" };
  const { data } = await admin.from("hero_offers").select("storage_path").eq("id", id).maybeSingle();
  const { error } = await admin.from("hero_offers").delete().eq("id", id);
  if (error) return { error: error.message };
  if (data?.storage_path) {
    const { error: storageError } = await admin.storage.from("hero-offers").remove([data.storage_path]);
    if (storageError) await reportServerError("hero_offer_storage_cleanup", storageError, { id });
  }
  await recordAdminAudit("hero_offer.delete", "hero_offer", id);
  revalidatePath("/"); revalidatePath("/admin");
  return { success: true };
}

export async function saveStoreSettings(input: StoreSettings) {
  const admin = await getAuthorizedAdminClient();
  if (!admin) return { error: "غير مصرح" };
  const value = normalizeStoreSettings(input);
  const payload = {
    id: "main", working_hours_primary: value.working_hours_primary, working_hours_note: value.working_hours_note,
    show_working_hours: value.show_working_hours, whatsapp_url: value.whatsapp_url, whatsapp_enabled: value.whatsapp_enabled,
    telegram_url: value.telegram_url, telegram_enabled: value.telegram_enabled, floating_chat_enabled: value.floating_chat_enabled,
    auto_currency_enabled: value.auto_currency_enabled, default_currency: value.default_currency, default_theme: value.default_theme,
    usd_egp: value.exchange_rates.USD, sar_egp: value.exchange_rates.SAR, aed_egp: value.exchange_rates.AED, kwd_egp: value.exchange_rates.KWD,
    qar_egp: value.exchange_rates.QAR, omr_egp: value.exchange_rates.OMR, bhd_egp: value.exchange_rates.BHD, jod_egp: value.exchange_rates.JOD,
    updated_at: new Date().toISOString(),
  };
  const { error } = await admin.from("store_settings").upsert(payload, { onConflict: "id" });
  if (error) return { error: error.message.includes("store_settings") ? "شغّل migration إعدادات المتجر أولاً ثم أعد الحفظ." : error.message };
  await recordAdminAudit("store_settings.update", "store_settings", "main");
  revalidatePath("/", "layout"); revalidatePath("/admin");
  return { success: true, data: value };
}
