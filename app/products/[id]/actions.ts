"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { notifyAdminWhatsApp } from "@/lib/whatsapp";
import { consumeRateLimit, hasValidImageSignature, isUuid } from "@/lib/security";
import { reportServerError } from "@/lib/observability";

export async function createPendingOrder(productSlug: string, payerPhone: string, amountPaid: number, idempotencyKey: string, proofData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "سجّل الدخول أولًا لإرسال الطلب.", needsLogin: true };

  const phone = payerPhone.replace(/\s+/g, "");
  if (!/^[+0-9]{8,20}$/.test(phone) || !Number.isFinite(amountPaid) || amountPaid <= 0 || !isUuid(idempotencyKey)) {
    return { error: "اكتب رقم هاتف ومبلغًا صحيحين." };
  }
  if (!(await consumeRateLimit("cash-order", user.id, 8, 3600))) return { error: "تم إرسال طلبات كثيرة. انتظر قليلًا ثم حاول مرة أخرى." };

  const { data: product } = await supabase
    .from("products")
    .select("id, name, price")
    .eq("slug", productSlug)
    .maybeSingle();

  if (!product) return { error: "المنتج غير متاح حاليًا." };
  if (Math.abs(Number(product.price) - amountPaid) > 0.01) return { error: `المبلغ المطلوب لهذه الخدمة هو ${Number(product.price).toLocaleString("ar-EG")} جنيه.` };

  const proof = proofData.get("proof");
  if (!(proof instanceof File) || proof.size === 0 || proof.size > 4 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(proof.type)) {
    return { error: "ارفع صورة إثبات JPG أو PNG أو WebP بحد أقصى 4 ميجابايت." };
  }
  const proofBytes = new Uint8Array(await proof.arrayBuffer());
  if (!hasValidImageSignature(proofBytes, proof.type)) return { error: "محتوى الملف ليس صورة صالحة." };
  const extension = proof.type === "image/webp" ? "webp" : proof.type === "image/png" ? "png" : "jpg";
  const proofPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("payment-proofs").upload(proofPath, proof, {
    contentType: proof.type,
    upsert: false,
  });
  if (uploadError) {
    if (uploadError.message.toLowerCase().includes("bucket")) return { error: "رفع إثبات الدفع يحتاج تفعيل تحديث قاعدة البيانات الجديد." };
    return { error: "تعذر رفع صورة التحويل. حاول بصورة أصغر." };
  }

  const { error } = await supabase.from("pending_orders").insert({
    user_id: user.id,
    product_id: product.id,
    payer_phone: phone,
    amount_paid: amountPaid,
    payment_proof_path: proofPath,
    idempotency_key: idempotencyKey,
  });

  if (error) {
    await supabase.storage.from("payment-proofs").remove([proofPath]);
    if (error.code === "23505") return { success: true };
    await reportServerError("create_pending_order", error, { code: error.code, userId: user.id });
    if (error.message.includes("pending_orders") || error.message.includes("schema cache")) return { error: "نظام فودافون كاش يحتاج تفعيل تحديث الدفع في قاعدة البيانات." };
    return { error: "تعذر تسجيل الطلب الآن. حاول مرة أخرى أو تواصل معنا." };
  }
  await notifyAdminWhatsApp({ service: product.name, customerPhone: phone, amount: amountPaid, method: "فودافون كاش" });
  revalidatePath("/admin");
  return { success: true };
}

export async function purchaseWithWallet(productSlug: string, idempotencyKey: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "سجّل الدخول أولًا لاستخدام المحفظة.", needsLogin: true };
  if (!isUuid(idempotencyKey)) return { error: "تعذر التحقق من العملية. حدّث الصفحة وحاول مجددًا." };
  if (!(await consumeRateLimit("wallet-purchase", user.id, 10, 600))) return { error: "محاولات شراء كثيرة. انتظر قليلًا ثم حاول مرة أخرى." };
  const { data: product } = await supabase.from("products").select("id, name, price").eq("slug", productSlug).maybeSingle();
  if (!product) return { error: "الخدمة غير موجودة في قاعدة البيانات. أضف كتالوج المنتجات من لوحة الأدمن." };
  const { data, error } = await supabase.rpc("purchase_with_wallet", { p_product_id: product.id, p_idempotency_key: idempotencyKey });
  if (error) {
    if (error.message.includes("insufficient_balance")) return { error: "رصيد المحفظة غير كافٍ. اشحن رصيدك أولًا." };
    if (error.message.includes("product_unavailable")) return { error: "الخدمة غير متاحة حاليًا." };
    if (error.message.includes("profile_missing")) return { error: "ملف حسابك غير مكتمل. سجل الخروج ثم ادخل مرة أخرى." };
    if (error.message.includes("purchase_with_wallet") || error.message.includes("schema cache")) return { error: "المحفظة تحتاج تفعيل تحديث الدفع في قاعدة البيانات." };
    await reportServerError("wallet_purchase", error, { code: error.code, userId: user.id, productId: product.id });
    return { error: "تعذر الدفع من المحفظة الآن. لم يتم خصم أي رصيد." };
  }
  const { data: profile } = await supabase.from("profiles").select("phone").eq("id", user.id).maybeSingle();
  await notifyAdminWhatsApp({ service: product.name, customerPhone: profile?.phone ?? user.phone ?? "", amount: Number(product.price), method: "المحفظة" });
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return { success: true, subscriptionId: data };
}
