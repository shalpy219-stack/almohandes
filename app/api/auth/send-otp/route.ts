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
    const fullName = cleanText(body.fullName, 120);
    const contactEmail = cleanText(body.contactEmail, 254).toLowerCase();
    if (!/^\+201[0125][0-9]{8}$/.test(phone) || fullName.length < 2 || (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))) return NextResponse.json({ error: "راجع رقم الهاتف والاسم والبريد الإلكتروني." }, { status: 400 });
    const identity = await requestFingerprint(phone);
    if (!(await consumeRateLimit("auth-otp-send", identity, 4, 900))) return NextResponse.json({ error: "تم طلب رموز كثيرة. انتظر 15 دقيقة ثم حاول مجددًا." }, { status: 429 });
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({ phone, options: { data: { full_name: fullName, phone, contact_email: contactEmail || null } } });
    if (error) { await reportServerError("auth_otp_send", error, { code: error.code }); return NextResponse.json({ error: "تعذر إرسال رمز التحقق الآن. حاول لاحقًا." }, { status: 400 }); }
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await reportServerError("auth_otp_send_invalid_request", error);
    return NextResponse.json({ error: "الطلب غير صالح." }, { status: 400 });
  }
}
