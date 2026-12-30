"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { consumeRateLimit, hasValidImageSignature, isUuid } from "@/lib/security";
import { reportServerError } from "@/lib/observability";

export async function createSupportTicket(subject: string, message: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "يجب تسجيل الدخول أولًا" };
  if (!(await consumeRateLimit("support-ticket", user.id, 5, 3600))) return { error: "وصلتنا عدة رسائل منك. انتظر قليلًا قبل فتح تذكرة جديدة." };

  const cleanSubject = subject.trim();
  const cleanMessage = message.trim();
  if (cleanSubject.length < 3 || cleanSubject.length > 140 || cleanMessage.length < 5 || cleanMessage.length > 4000) {
    return { error: "اكتب عنوانًا ووصفًا واضحًا للمشكلة" };
  }

  const { data, error } = await supabase.from("support_tickets").insert({
    user_id: user.id,
    subject: cleanSubject,
    message: cleanMessage,
  }).select("id, subject, message, status, admin_reply, created_at, updated_at").single();

  if (error) { await reportServerError("support_ticket_create", error, { code: error.code, userId: user.id }); return { error: "تعذر إرسال التذكرة الآن. حاول مرة أخرى." }; }
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return { data };
}

export async function requestWalletDeposit(amount: number, phoneLast4: string, idempotencyKey: string, proofData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "يجب تسجيل الدخول أولًا" };
  const digits = phoneLast4.replace(/\D/g, "");
  if (!Number.isFinite(amount) || amount < 10 || amount > 100000 || digits.length !== 4 || !isUuid(idempotencyKey)) return { error: "اكتب مبلغًا صحيحًا وآخر 4 أرقام من هاتف التحويل" };
  if (!(await consumeRateLimit("wallet-deposit", user.id, 5, 3600))) return { error: "تم إرسال طلبات إيداع كثيرة. انتظر قليلًا ثم حاول مجددًا." };
  const proof = proofData.get("proof");
  if (!(proof instanceof File) || proof.size === 0 || proof.size > 4 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(proof.type)) return { error: "ارفع صورة إثبات صحيحة بحد أقصى 4 ميجابايت" };
  const proofBytes = new Uint8Array(await proof.arrayBuffer());
  if (!hasValidImageSignature(proofBytes, proof.type)) return { error: "محتوى الملف ليس صورة صالحة." };
  const extension = proof.type === "image/webp" ? "webp" : proof.type === "image/png" ? "png" : "jpg";
  const proofPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("payment-proofs").upload(proofPath, proof, { contentType: proof.type, upsert: false });
  if (uploadError) return { error: "تعذر رفع صورة التحويل. تأكد من تفعيل تحديث قاعدة البيانات." };
  const { error } = await supabase.from("wallet_deposits").insert({ user_id: user.id, amount, phone_last4: digits, payment_proof_path: proofPath, idempotency_key: idempotencyKey });
  if (error) { await supabase.storage.from("payment-proofs").remove([proofPath]); if (error.code === "23505") return { success: true }; await reportServerError("wallet_deposit_request", error, { code: error.code, userId: user.id }); return { error: "تعذر تسجيل طلب الإيداع. حاول مرة أخرى." }; }
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  return { success: true };
}

export async function requestMissingSubscription(serviceName: string, notes: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "يجب تسجيل الدخول أولًا" };
  if (!(await consumeRateLimit("subscription-request", user.id, 5, 3600))) return { error: "تم إرسال طلبات كثيرة. انتظر قليلًا ثم حاول مجددًا." };
  const name = serviceName.trim();
  if (name.length < 2 || name.length > 120) return { error: "اكتب اسم الخدمة المطلوبة" };
  const cleanNotes = notes.trim().slice(0, 2000);
  const { error } = await supabase.from("subscription_requests").insert({ user_id: user.id, service_name: name, notes: cleanNotes || null });
  if (error) return { error: "تعذر إرسال الطلب الآن." };
  revalidatePath("/admin");
  return { success: true };
}
