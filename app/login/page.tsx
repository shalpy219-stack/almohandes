import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default function LoginPage({ searchParams }: { searchParams?: { next?: string; error?: string } }) {
  const configured = isSupabaseConfigured();
  const requested = searchParams?.next;
  const redirectTo = requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/dashboard";
  const initialMessage = searchParams?.error === "google_auth_failed"
    ? "لم يكتمل تسجيل الدخول بحساب Google. حاول مرة أخرى، وتأكد من اختيار الحساب الصحيح."
    : "";

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#020814]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_34%,rgba(21,151,255,.16),transparent_29rem),radial-gradient(circle_at_8%_88%,rgba(255,173,31,.08),transparent_24rem)]" />

      <header className="site-container relative z-10 flex w-full items-center justify-between py-5 sm:py-7">
        <Link href="/" className="group flex items-center gap-3" aria-label="المهندس - العودة للرئيسية">
          <span className="size-12 overflow-hidden rounded-2xl border border-[#1597ff]/30 bg-[#061321] shadow-[0_0_28px_rgba(21,151,255,.2)] transition group-hover:-translate-y-0.5">
            <img src="/brand-logo.png" alt="" width="48" height="48" className="size-full object-cover" />
          </span>
          <span>
            <strong className="block text-xl font-black leading-5 text-white">المهندس</strong>
            <small className="text-[11px] font-bold text-[#ffad1f]">للاشتراكات</small>
          </span>
        </Link>
        <Link href="/" className="rounded-xl border border-white/10 px-4 py-2 text-sm font-bold text-[#aebed2] hover:border-[#1597ff]/40 hover:text-white">العودة للرئيسية</Link>
      </header>

      <section className="site-container relative z-10 flex w-full flex-1 items-center justify-center py-8 sm:py-12">
        <div className="w-full max-w-[29rem]">
          <div className="mb-7 text-center">
            <p className="mb-2 text-sm font-extrabold text-[#ffad1f]">مرحبًا بعودتك</p>
            <h1 className="text-3xl font-black text-white sm:text-4xl">مرحبًا بك في المهندس</h1>
            <p className="mt-3 text-base leading-7 text-[#91a5be]">سجّل دخولك لإدارة اشتراكاتك ومحفظتك من مكان واحد.</p>
          </div>

          <LoginForm configured={configured} redirectTo={redirectTo} initialMessage={initialMessage} />

          <p className="mx-auto mt-6 max-w-sm text-center text-sm leading-6 text-[#71869f]">
            بمتابعة تسجيل الدخول، أنت توافق على شروط الاستخدام وسياسة الخصوصية.
          </p>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[.07] bg-[#06101e]/85">
        <div className="site-container flex min-h-16 items-center justify-between gap-4 py-4 text-sm text-[#8196af]">
          <span className="flex items-center gap-2 font-bold text-[#ccd6f6]"><ShieldCheck className="size-4 text-[#1597ff]" /> تسجيل آمن ومحمي</span>
          <span>© المهندس للاشتراكات</span>
        </div>
      </footer>
    </main>
  );
}
