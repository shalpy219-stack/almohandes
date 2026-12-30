import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cleanText, consumeRateLimit, hasTrustedOrigin, readJsonObject, requestFingerprint } from "@/lib/security";
import { reportServerError } from "@/lib/observability";

export async function POST(request: Request) {
  try {
    if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "طلب غير موثوق." }, { status: 403 });
    const body = await readJsonObject(request);
    if (!body) return NextResponse.json({ error: "الطلب غير صالح." }, { status: 400 });
    const mode = body.mode === "signup" ? "signup" : "login";
    const email = cleanText(body.email, 254).toLowerCase();
    const password = String(body.password ?? "");
    const fullName = cleanText(body.fullName, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128 || (mode === "signup" && fullName.length < 2)) return NextResponse.json({ error: "راجع البريد والاسم، واستخدم كلمة مرور من 8 أحرف على الأقل." }, { status: 400 });
    const identity = await requestFingerprint(email);
    if (!(await consumeRateLimit("auth-email", identity, 8, 900))) return NextResponse.json({ error: "محاولات دخول كثيرة. انتظر 15 دقيقة ثم حاول مجددًا." }, { status: 429 });
    const supabase = await createClient();
    const result = mode === "login" ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, contact_email: email } } });
    if (result.error) return NextResponse.json({ error: mode === "login" ? "البريد أو كلمة المرور غير صحيحين." : "تعذر إنشاء الحساب. ربما البريد مسجل بالفعل." }, { status: 400 });
    return NextResponse.json({ success: true, needsEmailConfirmation: mode === "signup" && !result.data.session }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await reportServerError("auth_email", error);
    return NextResponse.json({ error: "تعذر إتمام تسجيل الدخول الآن." }, { status: 400 });
  }
}
