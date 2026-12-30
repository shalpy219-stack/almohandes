import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cleanText, consumeRateLimit, hasTrustedOrigin, readJsonObject, requestFingerprint } from "@/lib/security";
import { reportServerError } from "@/lib/observability";
import { normalizeEgyptPhone } from "@/lib/phone";

export async function POST(request: Request) {
  try {
    if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "طلب غير موثوق." }, { status: 403 });
    const body = await readJsonObject(request);
    if (!body) return NextResponse.json({ error: "الطلب غير صالح." }, { status: 400 });
    const phone = normalizeEgyptPhone(String(body.phone ?? ""));
    const token = String(body.token ?? "").replace(/\D/g, "");
    const fullName = cleanText(body.fullName, 120);
    const contactEmail = cleanText(body.contactEmail, 254).toLowerCase();
    if (!/^\+201[0125][0-9]{8}$/.test(phone) || !/^\d{6}$/.test(token)) return NextResponse.json({ error: "رمز التحقق أو رقم الهاتف غير صحيح." }, { status: 400 });
    const identity = await requestFingerprint(phone);
    if (!(await consumeRateLimit("auth-otp-verify", identity, 8, 900))) return NextResponse.json({ error: "محاولات كثيرة. انتظر 15 دقيقة ثم حاول مجددًا." }, { status: 429 });
    const supabase = await createClient();
    const result = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
    if (result.error || !result.data.user) return NextResponse.json({ error: "رمز التحقق غير صحيح أو انتهت صلاحيته." }, { status: 400 });
    const { error: profileError } = await supabase.from("profiles").update({ full_name: fullName, phone, contact_email: contactEmail || null }).eq("id", result.data.user.id);
    if (profileError) await reportServerError("auth_profile_update", profileError, { code: profileError.code, userId: result.data.user.id });
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await reportServerError("auth_otp_verify", error);
    return NextResponse.json({ error: "تعذر تأكيد الرمز الآن." }, { status: 400 });
  }
}
