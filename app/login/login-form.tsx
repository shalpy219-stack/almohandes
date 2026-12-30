"use client";

import { useState } from "react";
import { Eye, EyeOff, LoaderCircle, Mail, MessageSquareText, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { normalizeEgyptPhone } from "@/lib/phone";

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" focusable="false">
      <path fill="#4285F4" d="M21.35 12.22c0-.71-.06-1.2-.2-1.72H12v3.25h5.37c-.11.81-.72 2.03-2.08 2.85l-.02.11 3.02 2.34.21.02c1.95-1.8 2.85-4.45 2.85-7.65Z" />
      <path fill="#34A853" d="M12 21.75c2.63 0 4.83-.87 6.44-2.37l-3.07-2.38c-.82.57-1.92.97-3.37.97a5.85 5.85 0 0 1-5.53-4.05l-.1.01-3.14 2.43-.03.1A9.72 9.72 0 0 0 12 21.75Z" />
      <path fill="#FBBC05" d="M6.47 13.92A5.97 5.97 0 0 1 6.16 12c0-.67.12-1.32.3-1.92v-.12L3.3 7.5l-.1.05A9.74 9.74 0 0 0 2.25 12c0 1.62.39 3.15.95 4.45l3.27-2.53Z" />
      <path fill="#EA4335" d="M12 6.03c1.83 0 3.06.79 3.77 1.45l2.75-2.68C16.82 3.18 14.63 2.25 12 2.25a9.72 9.72 0 0 0-8.8 5.3l3.26 2.53A5.88 5.88 0 0 1 12 6.03Z" />
    </svg>
  );
}

async function postAuth(url: string, body: Record<string, unknown>) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({})) as { error?: string; needsEmailConfirmation?: boolean };
    return { ok: response.ok, result };
  } catch {
    return { ok: false, result: { error: "تعذر الاتصال بالخدمة. تحقق من الإنترنت وحاول مرة أخرى." } };
  }
}

export function LoginForm({ configured, redirectTo = "/dashboard", initialMessage = "" }: { configured: boolean; redirectTo?: string; initialMessage?: string }) {
  const [method, setMethod] = useState<"phone" | "email">("email");
  const [emailMode, setEmailMode] = useState<"login" | "signup">("login");
  const [otpSent, setOtpSent] = useState(false);
  const [phone, setPhone] = useState(""); const [fullName, setFullName] = useState(""); const [contactEmail, setContactEmail] = useState(""); const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false); const [loading, setLoading] = useState(false); const [message, setMessage] = useState(initialMessage);

  async function signInWithGoogle() {
    setMessage("");
    if (!configured) return setMessage("التسجيل غير متاح حاليًا.");
    setLoading(true);
    const callbackUrl = new URL("/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("next", redirectTo);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl.toString(),
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      setLoading(false);
      setMessage("تعذر بدء تسجيل الدخول بحساب Google. دخول Google غير مفعّل بعد، استخدم البريد وكلمة المرور.");
    }
  }

  async function sendOtp() {
    setMessage(""); const normalized = normalizeEgyptPhone(phone);
    if (!/^\+201[0125][0-9]{8}$/.test(normalized)) return setMessage("اكتب رقم موبايل مصري صحيحًا.");
    if (!fullName.trim()) return setMessage("اكتب اسمك الكامل.");
    if (!configured) return setMessage("التسجيل غير متاح حاليًا.");
    setLoading(true); const { ok, result } = await postAuth("/api/auth/send-otp", { phone: normalized, fullName, contactEmail });
    setLoading(false); if (!ok) return setMessage(result.error ?? "تعذر إرسال الرمز.");
    setOtpSent(true); setMessage(`تم إرسال رمز التحقق إلى ${phone}`);
  }

  async function verifyOtp() {
    setMessage(""); if (!/^\d{6}$/.test(otp)) return setMessage("اكتب رمز التحقق المكوّن من 6 أرقام.");
    setLoading(true); const normalized = normalizeEgyptPhone(phone);
    const { ok, result } = await postAuth("/api/auth/verify-otp", { phone: normalized, token: otp, fullName, contactEmail });
    setLoading(false); if (!ok) return setMessage(result.error ?? "رمز التحقق غير صحيح أو انتهت صلاحيته."); window.location.href = redirectTo;
  }

  async function handleEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); if (!configured) return setMessage("التسجيل غير متاح حاليًا.");
    setLoading(true); const form = new FormData(event.currentTarget); const email = String(form.get("email")); const password = String(form.get("password")); const name = String(form.get("fullName") ?? "");
    const { ok, result } = await postAuth("/api/auth/email", { mode: emailMode, email, password, fullName: name });
    setLoading(false); if (!ok) return setMessage(result.error ?? "تعذر تسجيل الدخول."); if (result.needsEmailConfirmation) return setMessage("تم إنشاء الحساب. راجع بريدك لتأكيده."); window.location.href = redirectTo;
  }

  return <div className="relative overflow-hidden rounded-[1.5rem] border border-white/[.11] bg-[#071426]/90 p-5 shadow-[0_28px_90px_rgba(0,0,0,.38)] backdrop-blur-xl sm:p-7">
    <span className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#1597ff] to-transparent" />
    <Button type="button" variant="outline" onClick={signInWithGoogle} disabled={loading} className="mb-5 h-14 w-full gap-3 rounded-xl border-white/20 bg-white text-base font-black text-[#10243b] shadow-[0_10px_28px_rgba(0,0,0,.2)] hover:border-[#67bcff] hover:bg-[#edf7ff] focus-visible:ring-2 focus-visible:ring-[#1597ff]">
      {loading ? <LoaderCircle className="animate-spin" /> : <span className="grid size-9 place-items-center rounded-xl bg-white shadow-md"><GoogleIcon /></span>}
      الدخول بحساب Google
    </Button>
    <div className="mb-5 flex items-center gap-3 text-xs text-[#71869f]"><span className="h-px flex-1 bg-white/8" /><span>أو استخدم الهاتف أو البريد</span><span className="h-px flex-1 bg-white/8" /></div>
    <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#071522]/65 p-1"><button type="button" onClick={() => { setMethod("phone"); setMessage(""); }} className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold ${method === "phone" ? "bg-[#1597ff] text-[#061722]" : "text-[#8297b0]"}`}><Phone className="size-4" /> الهاتف</button><button type="button" onClick={() => { setMethod("email"); setMessage(""); }} className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold ${method === "email" ? "bg-[#1597ff] text-[#061722]" : "text-[#8297b0]"}`}><Mail className="size-4" /> البريد</button></div>
    {method === "phone" ? <div className="space-y-4"><div><h2 className="font-black text-white">دخول أو تسجيل برقم الهاتف</h2><p className="mt-1 text-sm text-[#8196af]">سنرسل رمز تحقق SMS للتأكد من رقمك.</p></div><label className="block text-sm text-[#aebed2]">الاسم الكامل<Input value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={otpSent} className="field-surface mt-2 h-12" placeholder="اكتب اسمك" /></label><label className="block text-sm text-[#aebed2]">رقم الهاتف<Input value={phone} onChange={(e) => setPhone(e.target.value)} disabled={otpSent} inputMode="tel" dir="ltr" className="field-surface mt-2 h-12 text-left" placeholder="010xxxxxxxx" /></label><label className="block text-sm text-[#aebed2]">البريد الإلكتروني <span className="text-[#71869f]">(اختياري)</span><Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} disabled={otpSent} type="email" dir="ltr" className="field-surface mt-2 h-12 text-left" placeholder="you@example.com" /></label>{otpSent && <label className="block text-sm text-[#aebed2]">رمز التحقق<Input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" maxLength={6} dir="ltr" className="field-surface mt-2 h-14 text-center text-2xl" placeholder="000000" /></label>}<Button onClick={otpSent ? verifyOtp : sendOtp} disabled={loading} className="h-12 w-full bg-[#ffad1f] font-black text-[#160d00] hover:bg-[#ffc45b]">{loading ? <LoaderCircle className="animate-spin" /> : <MessageSquareText />}{otpSent ? "تأكيد الرمز والدخول" : "إرسال رمز التحقق"}</Button>{otpSent && <button type="button" onClick={() => { setOtpSent(false); setOtp(""); setMessage(""); }} className="w-full text-sm text-[#67bcff]">تعديل رقم الهاتف</button>}</div> : <div><div className="mb-5 flex rounded-xl bg-[#071522]/65 p-1">{(["login", "signup"] as const).map((value) => <button key={value} type="button" onClick={() => setEmailMode(value)} className={`flex-1 rounded-lg py-2 text-sm font-bold ${emailMode === value ? "bg-white/10 text-white" : "text-[#71869f]"}`}>{value === "login" ? "دخول" : "حساب جديد"}</button>)}</div><form onSubmit={handleEmail} className="space-y-4">{emailMode === "signup" && <Input name="fullName" required placeholder="الاسم الكامل" className="field-surface h-12" />}<Input type="email" name="email" required dir="ltr" placeholder="you@example.com" className="field-surface h-12 text-left" /><span className="relative block"><Input type={showPassword ? "text" : "password"} name="password" required minLength={8} dir="ltr" placeholder="••••••••" className="field-surface h-12 pl-12 text-left" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#778ca5]">{showPassword ? <EyeOff /> : <Eye />}</button></span><Button type="submit" disabled={loading} className="h-12 w-full bg-[#ffad1f] font-black text-[#160d00] hover:bg-[#ffc45b]">{loading && <LoaderCircle className="animate-spin" />}{emailMode === "login" ? "دخول بالبريد" : "إنشاء الحساب"}</Button></form></div>}
    {message && <p className="mt-4 rounded-xl border border-amber-300/15 bg-amber-300/8 p-3 text-sm leading-6 text-amber-100">{message}</p>}
  </div>;
}
