"use client";

import { useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, LoaderCircle, Mail, MessageSquareText, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { normalizeEgyptPhone } from "@/lib/phone";
import { WhatsAppIcon } from "@/components/social-icons";

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" focusable="false">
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
    const result = (await response.json().catch(() => ({}))) as {
      error?: string;
      needsEmailConfirmation?: boolean;
    };
    return { ok: response.ok, result };
  } catch {
    return {
      ok: false,
      result: { error: "تعذر الاتصال بالخدمة. تحقق من الإنترنت وحاول مرة أخرى." },
    };
  }
}

export function LoginForm({
  configured,
  redirectTo = "/dashboard",
  initialMessage = "",
  whatsappUrl = "https://wa.me/201029503746",
}: {
  configured: boolean;
  redirectTo?: string;
  initialMessage?: string;
  whatsappUrl?: string;
}) {
  const [method, setMethod] = useState<"phone" | "email">("email");
  const [emailMode, setEmailMode] = useState<"login" | "signup">("login");
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [emailValue, setEmailValue] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(initialMessage);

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
      setMessage("تعذر بدء تسجيل الدخول بحساب Google. استخدم البريد وكلمة المرور أو حاول لاحقًا.");
    }
  }

  async function sendOtp() {
    setMessage("");
    const normalized = normalizeEgyptPhone(phone);
    if (!/^\+201[0125][0-9]{8}$/.test(normalized)) return setMessage("اكتب رقم موبايل مصري صحيحًا.");
    if (!fullName.trim()) return setMessage("اكتب اسمك الكامل.");
    if (!configured) return setMessage("التسجيل غير متاح حاليًا.");
    setLoading(true);
    const { ok, result } = await postAuth("/api/auth/send-otp", {
      phone: normalized,
      fullName,
      contactEmail,
    });
    setLoading(false);
    if (!ok) return setMessage(result.error ?? "تعذر إرسال الرمز.");
    setOtpSent(true);
    setMessage(`تم إرسال رمز التحقق إلى ${phone}`);
  }

  async function verifyOtp() {
    setMessage("");
    if (!/^\d{6}$/.test(otp)) return setMessage("اكتب رمز التحقق المكوّن من 6 أرقام.");
    setLoading(true);
    const normalized = normalizeEgyptPhone(phone);
    const { ok, result } = await postAuth("/api/auth/verify-otp", {
      phone: normalized,
      token: otp,
      fullName,
      contactEmail,
    });
    setLoading(false);
    if (!ok) return setMessage(result.error ?? "رمز التحقق غير صحيح أو انتهت صلاحيته.");
    window.location.href = redirectTo;
  }

  async function handleEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!configured) return setMessage("التسجيل غير متاح حاليًا.");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const name = String(form.get("fullName") ?? "");
    const { ok, result } = await postAuth("/api/auth/email", {
      mode: emailMode,
      email,
      password,
      fullName: name,
    });
    setLoading(false);
    if (!ok) return setMessage(result.error ?? "تعذر تسجيل الدخول.");
    if (result.needsEmailConfirmation) return setMessage("تم إنشاء الحساب. راجع بريدك لتأكيده.");
    window.location.href = redirectTo;
  }

  const resetWhatsappUrl = (() => {
    const base = whatsappUrl.includes("?") ? `${whatsappUrl}&` : `${whatsappUrl}?`;
    const text = emailValue.trim()
      ? `مرحبًا، أحتاج مساعدة في استعادة كلمة المرور لحسابي: ${emailValue.trim()}`
      : "مرحبًا، أحتاج مساعدة في استعادة كلمة المرور لحسابي في منصة المهندس.";
    return `${base}text=${encodeURIComponent(text)}`;
  })();

  if (showForgotHelp) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0b1f31] sm:p-7">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sky-50 text-[#075fa9] dark:bg-sky-500/15 dark:text-[#68c4ff]">
            <KeyRound className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              استعادة كلمة المرور
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              مساعدة سريعة عبر الدعم الرسمي
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-7 text-slate-700 dark:text-slate-300">
          إعادة تعيين كلمة المرور عبر البريد الإلكتروني غير مفعّلة تلقائيًا حاليًا. إذا كنت قد سجّلت باستخدام Google يمكنك الدخول مباشرة بزر Google، أو تواصل معنا عبر واتساب الرسمي لإعادة تفعيل دخولك فورًا.
        </p>

        <div className="mt-4">
          <label htmlFor="reset-email" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
            البريد الإلكتروني المرتبط بالحساب (اختياري)
          </label>
          <Input
            id="reset-email"
            type="email"
            dir="ltr"
            value={emailValue}
            onChange={(e) => setEmailValue(e.target.value)}
            placeholder="you@example.com"
            className="field-surface h-12 text-left"
          />
        </div>

        <a
          href={resetWhatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="keep-white mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075fa9] px-5 text-sm font-extrabold text-white transition hover:bg-[#0c79d8]"
        >
          <WhatsAppIcon className="size-5" />
          طلب استعادة كلمة المرور عبر واتساب
        </a>

        <button
          type="button"
          onClick={() => setShowForgotHelp(false)}
          className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          العودة لتسجيل الدخول
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0b1f31] sm:p-7">
      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={loading}
        className="mb-5 flex min-h-12 h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-extrabold text-slate-900 shadow-xs transition hover:border-[#075fa9] hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:bg-white dark:text-slate-900"
      >
        {loading ? <LoaderCircle className="size-5 animate-spin text-slate-700" /> : <GoogleIcon />}
        المتابعة بحساب Google
      </button>

      <div className="mb-5 flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        <span>أو استخدم البريد أو الهاتف</span>
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
      </div>

      {/* Method segmented control */}
      <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800" role="tablist" aria-label="طريقة الدخول">
        <button
          type="button"
          role="tab"
          aria-selected={method === "email"}
          onClick={() => {
            setMethod("email");
            setMessage("");
          }}
          className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm transition ${
            method === "email"
              ? "bg-white font-semibold text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
              : "font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          <Mail className="size-4" aria-hidden="true" /> البريد
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={method === "phone"}
          onClick={() => {
            setMethod("phone");
            setMessage("");
          }}
          className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm transition ${
            method === "phone"
              ? "bg-white font-semibold text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
              : "font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          <Phone className="size-4" aria-hidden="true" /> الهاتف
        </button>
      </div>

      {method === "phone" ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              دخول أو تسجيل برقم الهاتف
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
              سنرسل رمز تحقق SMS للتأكد من رقمك.
            </p>
          </div>

          <div>
            <label htmlFor="phone-full-name" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
              الاسم الكامل
            </label>
            <Input
              id="phone-full-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={otpSent}
              className="field-surface h-12"
              placeholder="اكتب اسمك الكامل"
            />
          </div>

          <div>
            <label htmlFor="phone-number" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
              رقم الهاتف
            </label>
            <Input
              id="phone-number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={otpSent}
              inputMode="tel"
              dir="ltr"
              className="field-surface h-12 text-left"
              placeholder="010xxxxxxxx"
            />
          </div>

          <div>
            <label htmlFor="phone-contact-email" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
              البريد الإلكتروني <span className="font-normal text-slate-500 dark:text-slate-400">(اختياري)</span>
            </label>
            <Input
              id="phone-contact-email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              disabled={otpSent}
              type="email"
              dir="ltr"
              className="field-surface h-12 text-left"
              placeholder="you@example.com"
            />
          </div>

          {otpSent && (
            <div>
              <label htmlFor="phone-otp" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
                رمز التحقق (6 أرقام)
              </label>
              <Input
                id="phone-otp"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                maxLength={6}
                dir="ltr"
                className="field-surface h-14 text-center text-2xl tracking-widest"
                placeholder="000000"
              />
            </div>
          )}

          <button
            type="button"
            onClick={otpSent ? verifyOtp : sendOtp}
            disabled={loading}
            className="keep-white flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#075fa9] text-sm font-extrabold text-white transition hover:bg-[#0c79d8] disabled:opacity-60"
          >
            {loading ? <LoaderCircle className="size-4 animate-spin" /> : <MessageSquareText className="size-4" />}
            {otpSent ? "تأكيد الرمز والدخول" : "إرسال رمز التحقق"}
          </button>

          {otpSent && (
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtp("");
                setMessage("");
              }}
              className="flex min-h-11 w-full cursor-pointer items-center justify-center text-sm font-bold text-[#075fa9] hover:underline dark:text-[#7dd3fc]"
            >
              تعديل رقم الهاتف
            </button>
          )}
        </div>
      ) : (
        <div>
          {/* Login / Signup segmented control */}
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800" role="tablist" aria-label="نوع العملية">
            {(["login", "signup"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={emailMode === value}
                onClick={() => {
                  setEmailMode(value);
                  setMessage("");
                }}
                className={`min-h-11 cursor-pointer rounded-lg text-sm transition ${
                  emailMode === value
                    ? "bg-white font-semibold text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                    : "font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                {value === "login" ? "دخول" : "حساب جديد"}
              </button>
            ))}
          </div>

          <form onSubmit={handleEmail} className="space-y-4">
            {emailMode === "signup" && (
              <div>
                <label htmlFor="auth-full-name" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
                  الاسم الكامل
                </label>
                <Input
                  id="auth-full-name"
                  name="fullName"
                  required
                  placeholder="اكتب اسمك الكامل"
                  className="field-surface h-12"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
                البريد الإلكتروني
              </label>
              <Input
                id="auth-email"
                type="email"
                name="email"
                required
                dir="ltr"
                value={emailValue}
                onChange={(e) => setEmailValue(e.target.value)}
                placeholder="you@example.com"
                className="field-surface h-12 text-left"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
                كلمة المرور
              </label>
              <span className="relative block">
                <Input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  minLength={8}
                  dir="ltr"
                  placeholder="••••••••"
                  className="field-surface h-12 pl-12 text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute left-0.5 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </span>

              {emailMode === "login" && (
                <div className="mt-1 text-start">
                  <button
                    type="button"
                    onClick={() => setShowForgotHelp(true)}
                    className="inline-flex min-h-11 cursor-pointer items-center px-1 text-xs font-bold text-[#075fa9] underline-offset-4 hover:underline dark:text-[#7dd3fc]"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="keep-white flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#075fa9] text-sm font-extrabold text-white transition hover:bg-[#0c79d8] disabled:opacity-60"
            >
              {loading && <LoaderCircle className="size-4 animate-spin" />}
              {emailMode === "login" ? "دخول بالبريد" : "إنشاء الحساب"}
            </button>
          </form>
        </div>
      )}

      {message && (
        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold leading-6 text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100">
          {message}
        </p>
      )}
    </div>
  );
}
